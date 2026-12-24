import type { IAutoMovieMotionInterval, IAutoMovieResolvedSet } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { overlapInTime } from "./overlapInTime";
import { partOfFrame } from "./partOfFrame";
import { placeFinding } from "./placeFinding";
import { reachedSpans } from "./reachedSpans";
import { stagingFinding } from "./stagingFinding";
import { statementInterval } from "./statementInterval";

type IPart = AutoMoviePhysicsLooseSimulation.IPart;
type IContact = AutoMoviePhysicsLooseSimulation.IContact;

/**
 * Write what the author states about touches as the simulation of loose things takes it.
 *
 * Of two statements about one pair the later one counts, so they keep their order. Two parts that a
 * relation joins may lie in each other where it joins them, as long as no statement names the
 * pair. So these stand before all others.
 *
 * A pair that shall keep a distance is met like any other one here. What moves by itself takes no
 * other way, and the report judges the distance.
 *
 * @param moves Whether a part moves by itself at some second. A whole body does with any of its
 *   parts.
 * @param tell Takes the findings, each at its statement.
 */
export function contactsOfLoose(timed: ITimed, moves: (part: IPart) => boolean, tell: IPasses["tell"]): readonly IContact[] {
  const { staging, schedule: { seconds } } = timed;
  const joined: IContact[] = [];
  const stated: IContact[] = [];
  for (const [statement, resolved] of staging.statements.entries()) {
    const { statement: declared, frames, sets } = resolved;
    const during: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    if (!(during.start <= during.end)) continue;
    if (declared.type === "relation") {
      const [a, b] = frames.slice(0, 2).map((frame) => partOfFrame(staging, frame));
      if (!a || !b || (!moves(a) && !moves(b))) continue;
      const pair = { statement, a: [a], b: [b], during, breaks: null, resists: null };
      if (declared.meet === "frames") joined.push({ ...pair, response: "passes" });
      else stated.push({ ...pair, response: { type: "meets", ...(declared.friction === undefined ? {} : { friction: declared.friction }) } });
      continue;
    }
    if (declared.type !== "meeting") continue;

    const { law } = declared;
    const sides = [declared.a, declared.b].map((side, index) => reachedSpans(timed, sets[index] as IAutoMovieResolvedSet, side.only !== undefined, during));
    const singles: boolean = sides.flat().some(({ only }) => only?.some(({ body, link, solids }) => solids !== null && moves({ body, link, loose: null })));
    for (const one of sides[0]!)
      for (const other of sides[1]!) {
        if (!overlapInTime(one.during, other.during)) continue;
        const [a, b]: readonly (readonly IPart[])[] = [one, other].map(({ on, only }) =>
          only === undefined ? on.map((body) => ({ body, link: null, loose: null })) : only.map(({ body, link }) => ({ body, link, loose: null })),
        );
        if (![...a!, ...b!].some(moves)) continue;
        const pair = {
          statement,
          during: { start: Math.max(one.during.start, other.during.start), end: Math.min(one.during.end, other.during.end) },
          breaks: law.type === "stick" ? (law.breaks ?? null) : null,
          resists: law.type === "pass" ? (law.resists ?? null) : null,
        };
        if (law.type === "pass" || law.type === "stick") {
          stated.push({ ...pair, a: a!, b: b!, response: law.type === "pass" ? "passes" : "sticks" });
          continue;
        }
        const { friction, rebound } = law.type === "solid" ? law : {};
        const response: AutoMoviePhysicsLooseSimulation.IMeets = {
          type: "meets",
          ...(friction === undefined ? {} : { friction }),
          ...(rebound === undefined ? {} : { restitution: rebound }),
        };
        stated.push({ ...pair, a: a!, b: b!, response });
        const answers: "a" | "b" | "none" | undefined = law.type === "solid" ? law.moves : undefined;
        if (answers === undefined) continue;
        // What shall go on as if nothing had met it passes the other side, which leads it alone.
        const [first, second]: readonly (readonly IPart[])[] = [a!, b!].map((side) => side.flatMap((part) => partsOf(timed, part)));
        const loose: readonly (readonly IPart[])[] = [first!, second!].map((side) => side.filter(moves));
        const led: readonly (readonly IPart[])[] = [first!, second!].map((side) => side.filter((part) => !moves(part)));
        const pass = (from: readonly IPart[], to: readonly IPart[]): void => {
          if (from.length > 0 && to.length > 0) stated.push({ ...pair, a: from, b: to, response: "passes" });
        };
        if (answers !== "a") pass(loose[0]!, led[1]!);
        if (answers !== "b") pass(led[0]!, loose[1]!);
        if (answers === "none") pass(loose[0]!, loose[1]!);
        else if (loose[0]!.length > 0 && loose[1]!.length > 0)
          // @todo It waits for a touch in the simulation that names the side that answers. Then `answers` is
          // handed over with the pair.
          tell(
            placeFinding(
              staging,
              statement,
              stagingFinding({
                kind: "uncalculated",
                segments: ["law", "moves"],
                value: answers,
                expected: "A touch that is calculated as it is stated",
                reason: "Both sides move by themselves, and the engine does not let such a touch change one of them alone yet. It changes both.",
                fix: "Leave `moves` out, or lead the side that shall not change.",
              }),
            ),
          );
      }
    if (singles)
      // @todo It waits for parts in the simulation that name single solids. Then those of the statement are
      // handed over with their link.
      tell(
        placeFinding(
          staging,
          statement,
          stagingFinding({
            kind: "uncalculated",
            segments: ["law"],
            value: law.type,
            expected: "A touch of the solids that are named",
            reason: "It names single solids of a link that moves by itself, and the engine tells touches of such a link by the whole link yet. It counts for all solids of these links.",
            fix: "Name whole links, or give the solid a link of its own.",
          }),
        ),
      );
  }
  return [...joined, ...stated];
}

/** The links and the loose parts of what a statement names. */
function partsOf({ staging }: Pick<ITimed, "staging">, part: IPart): readonly IPart[] {
  const { body, link, loose } = part;
  if (link !== null || loose !== null) return [part];
  const { rig } = staging.bodies[body]!;
  return [
    ...rig.links.map((_, number): IPart => ({ body, link: number, loose: null })),
    ...(rig.rig.loose ?? []).map((_, number): IPart => ({ body, link: null, loose: number })),
  ];
}
