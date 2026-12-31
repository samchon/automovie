import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { compareMeetings } from "../contact-resting/compareMeetings";
import type { IPairLaw } from "./IPairLaw";
import type { IPairRules } from "./IPairRules";
import type { ISolidUnit } from "./ISolidUnit";
import type { ITouch } from "./ITouch";
import type { ITouchLink } from "./ITouchLink";
import { containsUnit } from "./containsUnit";
import { solidSlack } from "./solidSlack";

/**
 * Tell what two units of solids have to keep, by the one table of the clearance.
 *
 * Two links with a common joint overlap by construction and are no pair, unless a relation of
 * their rig asks for them. Then the meeting that names both and counts over the others (`compareMeetings`), then what a touch lets
 * through, then the relation of their rig, and at last the clearance that all share. So what a
 * staging states of two parts outranks what their rig keeps in every pose, for a hand on a hip as
 * for a crane that sets a load down on its own bed. A touch leaves a rule that one lies inside the
 * other, and lets no less through than the rig.
 *
 * The shared clearance speaks of the drawn surfaces where both links state how far these stand out.
 * It does not count between the links of one body, which overlap as their rig was built.
 *
 * A distance counts as kept until it is missed by the whole tolerance that is declared for it. A solve and a
 * way around aim half of it further out, so that what lies between two solved seconds still counts.
 *
 * Another way is looked for where a distance is to be kept, and around a touch, which itself stays.
 * What is stated to be solid, to stick or to be passed through is led nowhere.
 *
 * @returns `null` for no pair, and the name of what is missing for one of which nobody states
 * what it keeps.
 */
export function pairLaw(
  { drawn, meetings, rigs, second, until = second, staging, touches }: IPairRules,
  a: ISolidUnit,
  b: ISolidUnit,
): IPairLaw | string | null {
  const { clearance, tolerance } = staging.staging;
  const allowed: number = clearance?.tolerance ?? tolerance.distance;
  // Solids that may touch share the tolerance: one half is the depth of the touch, and the other one is the miss.
  const slack: number = solidSlack(allowed);
  const isFirst = (
    rule: AutoMovieKinematicsClearanceMeasuring.IRule,
  ): boolean => holds(rule.a, a) && holds(rule.b, b);
  let rule: AutoMovieKinematicsClearanceMeasuring.IRule | undefined;
  if (a.body === b.body) {
    const bodyRules = rigs[a.body]!;
    for (let i: number = 0; i < bodyRules.length; ++i) {
      const one = bodyRules[i]!;
      if (isFirst(one) || (holds(one.a, b) && holds(one.b, a))) {
        rule = one;
        break;
      }
    }
    if (rule === undefined) {
      const { links } = staging.bodies[a.body]!.rig;
      if (
        a.link === b.link ||
        links[a.link]!.parent === b.link ||
        links[b.link]!.parent === a.link
      )
        return null;
    }
  }
  const solid = (depth: number, statement: number, away: boolean): IPairLaw => ({
    type: "solid",
    isFirstInside: false,
    gap: -depth,
    slack,
    statement,
    away,
    yields: null,
  });
  const clear = (
    margin: number,
    statement: number,
    yields: IPairLaw["yields"],
  ): IPairLaw => ({
    type: "clear",
    isFirstInside: false,
    gap: margin + drawnOut(drawn, a, b),
    slack: allowed,
    statement,
    away: true,
    yields,
  });

  // The one meeting that counts over all others that name the pair, without allocating an array.
  let best: IPairRules["meetings"][number] | undefined;
  let direct: boolean = false;
  /** The side that the peers of its rank let give way, by the units of this pair, `undefined` where they differ. */
  let agreed: IPairLaw["yields"] | undefined;
  for (let i: number = meetings.length - 1; i >= 0; --i) {
    const meeting = meetings[i]!;
    const forward: boolean =
      containsUnit(meeting.a, meeting.bodiesA, a) &&
      containsUnit(meeting.b, meeting.bodiesB, b);
    const turned: boolean =
      !forward &&
      containsUnit(meeting.a, meeting.bodiesA, b) &&
      containsUnit(meeting.b, meeting.bodiesB, a);
    if (!forward && !turned) continue;
    const yields: IPairLaw["yields"] = yieldsOf(meeting, forward);
    const stronger: boolean = best === undefined || compareMeetings(meeting, best) > 0;
    if (best === undefined || meeting.rank !== best.rank) {
      if (stronger) agreed = yields;
    } else if (agreed !== yields) agreed = undefined;
    if (stronger) {
      best = meeting;
      direct = forward;
    }
  }
  if (best !== undefined) {
    const { law, statement } = best;
    if (law.type === "pass") return null;
    if (law.type !== "clear")
      return solid(
        law.type === "solid" ? (law.depth ?? slack) : slack,
        statement,
        false,
      );
    const margin: number | undefined = law.margin ?? clearance?.margin;
    // Peers of one rank that let unlike sides give way resolve nothing between them, so both give way.
    return margin === undefined
      ? "clearance"
      : clear(
          margin,
          statement,
          best.rank !== undefined && agreed === undefined ? "both" : yieldsOf(best, direct),
        );
  }

  if (
    touches.length > 0 &&
    rule?.type !== "inside" &&
    (rule !== undefined || (a.body !== b.body && clearance !== null))
  ) {
    let matched: boolean = false;
    let maxDepth: number = Math.max(slack, -(rule?.gap ?? 0));
    let allAway: boolean = true;
    for (let i: number = 0; i < touches.length; ++i) {
      const one: ITouch = touches[i]!;
      if (
        (names(one.a, a) && names(one.b, b)) ||
        (names(one.a, b) && names(one.b, a))
      ) {
        matched = true;
        if (one.depth > maxDepth) maxDepth = one.depth;
        if (allAway && !leadsAway(one, second, until)) allAway = false;
      }
    }
    if (matched) return solid(maxDepth, -1, allAway);
  }
  if (rule)
    return {
      type: rule.type === "apart" ? "clear" : "inside",
      isFirstInside: isFirst(rule),
      gap: rule.gap,
      slack: rule.tolerance,
      statement: -1,
      away: true,
      yields: null,
    };
  if (a.body === b.body) return null;
  return clearance ? clear(clearance.margin, -1, null) : "clearance";
}

/**
 * The side that a meeting lets give way, by the units of the asked pair. The author names the sides of the statement,
 * and the pair may stand the other way round.
 */
function yieldsOf({ law }: IPairRules["meetings"][number], direct: boolean): IPairLaw["yields"] {
  if (law.type !== "clear") return null;
  const { yields = null } = law;
  return yields === "both" || yields === null || direct ? yields : yields === "a" ? "b" : "a";
}

/** Whether what is too near at a second may be led around. The touch itself stays, and so does what lies behind a goal. */
function leadsAway({ by, core }: ITouch, second: number, until: number): boolean {
  return second < core.start || (by === "relation" && until > core.end);
}

/** How far the drawn surfaces of both links stand out of their solids together, or 0 where one does not state it. */
function drawnOut(
  drawn: IPairRules["drawn"],
  a: ISolidUnit,
  b: ISolidUnit,
): number {
  const one: number | undefined = drawn[a.body]![a.link];
  const other: number | undefined = drawn[b.body]![b.link];
  return one === undefined || other === undefined ? 0 : one + other;
}

function holds(
  { links, solids }: AutoMovieKinematicsClearanceMeasuring.IParts,
  { link, numbers }: ISolidUnit,
): boolean {
  return (
    links.includes(link) ||
    numbers.every((number) => solids.includes(number))
  );
}

function names(
  links: readonly ITouchLink[],
  { body, link }: ISolidUnit,
): boolean {
  for (let i: number = 0; i < links.length; ++i)
    if (links[i]!.body === body && links[i]!.link === link) return true;
  return false;
}
