import type {
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "./IPairLaw";
import type { IPairMeeting } from "./IPairMeeting";
import type { ISolidUnit } from "./ISolidUnit";
import type { ITouch } from "./ITouch";
import type { ITouchLink } from "./ITouchLink";

/**
 * Tell what two units of solids have to keep, by the one table of the clearance.
 *
 * Two links with a common joint overlap by construction and are no pair, unless a relation of
 * their rig asks for them. Then the last meeting that names both counts, then what a touch lets
 * through, then the relation of their rig, and at last the clearance that all share. So what a
 * staging states of two parts outranks what their rig keeps in every pose, for a hand on a hip as
 * for a crane that sets a load down on its own bed. A touch leaves a rule that one lies inside the
 * other, and lets no less through than the rig.
 *
 * The shared clearance speaks of the drawn surfaces where both links state how far these stand out.
 * It does not count between the links of one body, which overlap as their rig was built.
 *
 * Another way is looked for where a distance is to be kept, and around a touch, which itself stays.
 * What is stated to be solid, to stick or to be passed through is led nowhere.
 *
 * @returns `null` for no pair, and the name of what is missing for one of which nobody states
 * what it keeps.
 */
export function pairLaw(
  { meetings, rigs, second, staging, touches }: IPairRules,
  a: ISolidUnit,
  b: ISolidUnit,
): IPairLaw | string | null {
  const { clearance, tolerance } = staging.staging;
  const slack: number = (clearance?.tolerance ?? tolerance.distance) / 2;
  const isFirst = (
    rule: AutoMovieKinematicsClearanceMeasuring.IRule,
  ): boolean => holds(rule.a, a) &&
    holds(rule.b, b);
  const rule: AutoMovieKinematicsClearanceMeasuring.IRule | undefined = a.body === b.body
    ? rigs[a.body]!.find((one) => isFirst(one) || (holds(one.a, b) && holds(one.b, a)))
    : undefined;
  if (a.body === b.body && rule === undefined) {
    const { links } = staging.bodies[a.body]!.rig;
    if (
      a.link === b.link ||
      links[a.link]!.parent === b.link ||
      links[b.link]!.parent === a.link
    )
      return null;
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
    gap: margin + drawnOut(staging, a, b),
    slack,
    statement,
    away: true,
    yields,
  });

  const isDirect = (
    { a: one, b: other, bodiesA, bodiesB }: IPairRules["meetings"][number],
  ): boolean => contains(one, bodiesA, a) &&
    contains(other, bodiesB, b);
  const isTurned = (
    { a: one, b: other, bodiesA, bodiesB }: IPairRules["meetings"][number],
  ): boolean => contains(one, bodiesA, b) &&
    contains(other, bodiesB, a);
  const meeting: IPairRules["meetings"][number] | undefined = meetings.filter((
    one,
  ) => isDirect(one) || isTurned(one)).at(
    -1,
  );
  if (meeting) {
    const { law, statement } = meeting;
    if (law.type === "pass") return null;
    if (law.type !== "clear")
      return solid(law.type === "solid" ? (law.depth ?? slack) : slack, statement, false);
    const margin: number | undefined = law.margin ?? clearance?.margin;
    const { yields = null } = law;
    // The author names the sides of the statement, and this pair may stand the other way round.
    return margin === undefined
      ? "clearance"
      : clear(
          margin,
          statement,
          yields === "both" || yields === null || isDirect(meeting)
            ? yields
            : yields === "a"
              ? "b"
              : "a",
        );
  }
  const joined: readonly ITouch[] = touches.filter(
    (one) => (names(one.a, a) && names(one.b, b)) || (names(one.a, b) && names(one.b, a)),
  );
  if (joined.length > 0 && rule?.type !== "inside")
    return solid(Math.max(slack, -(rule?.gap ?? 0), ...joined.map((
    { depth },
  ) => depth)), -1, joined.every((
    one,
  ) => leadsAway(one, second)));
  if (rule)
    return { type: rule.type === "apart" ? "clear" : "inside", isFirstInside: isFirst(rule), gap: rule.gap, slack: rule.tolerance / 2, statement: -1, away: true, yields: null };
  if (a.body === b.body) return null;
  return clearance ? clear(clearance.margin, -1, null) : "clearance";
}

/** Everything that can decide over a pair at one time. */
interface IPairRules {
  readonly staging: IAutoMovieResolvedStaging;

  /** The time in which all of it holds, by a second inside. */
  readonly second: number;

  /** The relations of the rig of each body. */
  readonly rigs: readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[];

  /** The meetings that hold, with the bodies that belong to both groups now. */
  readonly meetings: readonly (IPairMeeting & { readonly bodiesA: ReadonlySet<number>; readonly bodiesB: ReadonlySet<number> })[];

  /** The touches that are let through. */
  readonly touches: readonly ITouch[];
}

/** Whether what is too near at a second may be led around. The touch itself stays, and so does what lies behind a goal. */
function leadsAway({ by, core }: ITouch, second: number): boolean {
  return by !== "passage" &&
    (second < core.start ||
    (by === "relation" &&
    second > core.end));
}

/** How far the drawn surfaces of both links stand out of their solids together, or 0 where one does not state it. */
function drawnOut(
  { bodies }: IAutoMovieResolvedStaging,
  a: ISolidUnit,
  b: ISolidUnit,
): number {
  const [one, other] = [a, b].map(({ body, link }) => {
    const { links, rig } = bodies[body]!.rig;
    return rig.links.find(({ id }) => id === links[link]!.id)!.drawn;
  });
  return one === undefined || other === undefined ? 0 : one + other;
}

function holds(
  { links, solids }: AutoMovieKinematicsClearanceMeasuring.IParts,
  { link, numbers }: ISolidUnit,
): boolean {
  return links.includes(link) ||
    numbers.every((number) => solids.includes(number));
}

function contains(
  set: IAutoMovieResolvedSet,
  bodies: ReadonlySet<number>,
  { body, link, numbers }: ISolidUnit,
): boolean {
  const own = set.parts.find((part) => part.body === body);
  return own
    ? own.links.includes(link) || numbers.every((number) => own.solids.includes(number))
    : bodies.has(body);
}

function names(
  links: readonly ITouchLink[],
  { body, link }: ISolidUnit,
): boolean {
  return links.some((one) => one.body === body && one.link === link);
}
