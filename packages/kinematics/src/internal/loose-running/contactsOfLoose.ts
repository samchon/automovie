import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSet,
  IAutoMovieRigLink,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { meetingStatementsOf } from "../contact-resting/meetingStatementsOf";
import { partOfFrame } from "../frame-owners/partOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { prepareNamed } from "../rig-asking/prepareNamed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { reachedSpans } from "../span-correcting/reachedSpans";

/**
 * Write what the author states about touches as the simulation of loose things takes it.
 *
 * Of two entries about one pair the later one counts. So statements keep their order, and meetings stand among their
 * own places in the order of `compareMeetings`. Two parts that a
 * relation joins may lie in each other where it joins them, as long as no statement names the
 * pair. So these stand before all others.
 *
 * A pair that shall keep a distance is met like any other one here. What moves by itself takes no
 * other way, and the report judges the distance.
 *
 * @param moves Whether a part moves by itself at some second. A whole body does with any of its
 *   parts.
 */
export function contactsOfLoose(
  timed: ITimed,
  moves: (part: IPart) => boolean,
): readonly IContact[] {
  const { staging, schedule: { seconds } } = timed;
  const declared = prepareNamed<IAutoMovieRigLink>();
  const solidNames = (
    body: number,
    link: number,
    solids: readonly number[],
  ): readonly string[] => {
    const { rig, links } = staging.bodies[body]!.rig;
    const own = declared(rig.links, links[link]!.id)!.solids;
    return solids.map((solid) => own[solid]!.id);
  };
  const joined: IContact[] = [];
  const stated: IContact[] = [];
  // Meetings take the places of meetings, from the weakest to the one that counts over all others.
  const meetings: Int32Array = meetingStatementsOf(staging).reverse();
  let meeting: number = 0;
  for (let at: number = 0; at < staging.statements.length; ++at) {
    const statement: number = staging.statements[at]!.statement.type === "meeting" ? meetings[meeting++]! : at;
    const resolved = staging.statements[statement]!;
    const declared = resolved.statement;
    if (declared.type !== "relation" && declared.type !== "meeting") continue;
    const { frames, sets } = resolved;
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      statement,
    );
    if (during.start > during.end) continue;
    if (declared.type === "relation") {
      const [a, b] = frames.slice(0, 2).map((frame) =>
        partOfFrame(staging, frame),
      );
      if (!a || !b || (!moves(a) && !moves(b))) continue;
      const pair = {
        statement,
        a: [a],
        b: [b],
        during,
        breaks: null,
        resists: null,
      };
      if (declared.meet === "frames")
        joined.push({ ...pair, response: "passes" });
      else stated.push({ ...pair, response: { type: "meets", ...(declared.friction === undefined ? {} : { friction: declared.friction }) } });
      continue;
    }

    const { law } = declared;
    const sides = [declared.a, declared.b].map((side, index) =>
      reachedSpans(
        timed,
        sets[index] as IAutoMovieResolvedSet,
        side.only !== undefined,
        during,
      ),
    );
    for (const one of sides[0]!)
      for (const other of sides[1]!) {
        if (!overlapInTime(one.during, other.during)) continue;
        const [a, b]: readonly (readonly IPart[])[] = [one, other].map(
          ({ on, only }) =>
            only === undefined
              ? on.map((body) => ({ body, link: null, loose: null }))
              : only.map(({ body, link, solids }) => ({
                  body,
                  link,
                  loose: null,
                  ...(solids === null ? {} : { solids: solidNames(body, link!, solids) }),
                })),
        );
        if (!a!.some(moves) && !b!.some(moves)) continue;
        const pair = {
          statement,
          during: {
            start: Math.max(one.during.start, other.during.start),
            end: Math.min(one.during.end, other.during.end),
          },
          breaks: law.type === "stick" ? (law.breaks ?? null) : null,
          resists: law.type === "pass" ? (law.resists ?? null) : null,
        };
        if (law.type === "pass" || law.type === "stick") {
          stated.push({
            ...pair,
            a: a!,
            b: b!,
            response: law.type === "pass" ? "passes" : "sticks",
          });
          continue;
        }
        const { friction, rebound } = law.type === "solid" ? law : {};
        const response: AutoMoviePhysicsLooseSimulation.IMeets = {
          type: "meets",
          ...(friction === undefined ? {} : { friction }),
          ...(rebound === undefined ? {} : { restitution: rebound }),
        };
        const answers: "a" | "b" | "none" | undefined = law.type === "solid"
          ? law.moves
          : undefined;
        stated.push({
          ...pair,
          a: a!,
          b: b!,
          response,
          ...(answers === "a" || answers === "b" ? { moves: answers } : {}),
        });
        if (answers === undefined) continue;
        // What shall go on as if nothing had met it passes what is led, so neither has to wait for the other.
        const [first, second]: readonly (readonly IPart[])[] = [a!, b!].map(
          (side) => side.flatMap((part) => partsOf(timed, part)),
        );
        const loose: readonly (readonly IPart[])[] = [first!, second!].map(
          (side) => side.filter(moves),
        );
        const led: readonly (readonly IPart[])[] = [first!, second!].map(
          (side) => side.filter((part) => !moves(part)),
        );
        const pass = (from: readonly IPart[], to: readonly IPart[]): void => {
        if (from.length > 0 && to.length > 0)
            stated.push({ ...pair, a: from, b: to, response: "passes" });
      };
        if (answers !== "a") pass(loose[0]!, led[1]!);
        if (answers !== "b") pass(led[0]!, loose[1]!);
        if (answers === "none") pass(loose[0]!, loose[1]!);
      }
  }
  return [...joined, ...stated];
}
type IPart = AutoMoviePhysicsLooseSimulation.IPart;

type IContact = AutoMoviePhysicsLooseSimulation.IContact;

/** The links and the loose parts of what a statement names. */
function partsOf(
  { staging }: Pick<ITimed, "staging">,
  part: IPart,
): readonly IPart[] {
  const { body, link, loose } = part;
  if (link !== null || loose !== null) return [part];
  const { rig } = staging.bodies[body]!;
  return [
    ...rig.links.map((_, number): IPart => ({ body, link: number, loose: null })),
    ...(rig.rig.loose ?? []).map((_, number): IPart => ({ body, link: null, loose: number })),
  ];
}
