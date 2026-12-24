import type { IAutoMovieResolvedSet, IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IPairLaw } from "./IPairLaw";
import type { IPairMeeting } from "./IPairMeeting";
import type { IRigParts } from "./IRigParts";
import type { IRigRule } from "./IRigRule";
import type { ISolidUnit } from "./ISolidUnit";
import type { ITouch } from "./ITouch";
import type { ITouchLink } from "./ITouchLink";

/** Everything that can decide over a pair at one time. */
interface IPairRules {
  readonly staging: IAutoMovieResolvedStaging;

  /** The relations of the rig of each body. */
  readonly rigs: readonly (readonly IRigRule[])[];

  /** The meetings that hold, with the bodies that belong to both groups now. */
  readonly meetings: readonly (IPairMeeting & { readonly bodiesA: ReadonlySet<number>; readonly bodiesB: ReadonlySet<number> })[];

  /** The touches that are let through. */
  readonly touches: readonly ITouch[];
}

/**
 * Tell what two units of solids have to keep, by the one table of the clearance.
 *
 * Two links with a common joint overlap by construction and are no pair, unless a relation of
 * their rig asks for them. Then the last meeting that names both counts, then what a touch lets
 * through, and at last the clearance that all share. That one speaks of the drawn surfaces where
 * both links state how far these stand out.
 *
 * @returns `null` for no pair, and the name of what is missing for one of which nobody states
 * what it keeps.
 */
export function pairLaw({ meetings, rigs, staging, touches }: IPairRules, a: ISolidUnit, b: ISolidUnit): IPairLaw | string | null {
  const { clearance, tolerance } = staging.staging;
  const slack: number = (clearance?.tolerance ?? tolerance.distance) / 2;
  if (a.body === b.body) {
    const { links } = staging.bodies[a.body]!.rig;
    const isFirst = (rule: IRigRule): boolean => holds(rule.a, a) && holds(rule.b, b);
    const rule: IRigRule | undefined = rigs[a.body]!.find((one) => isFirst(one) || (holds(one.a, b) && holds(one.b, a)));
    if (rule?.proven) return null;
    if (rule) return { type: rule.type === "apart" ? "clear" : "inside", isFirstInside: isFirst(rule), gap: rule.gap, slack: rule.tolerance / 2, statement: -1 };
    if (a.link === b.link || links[a.link]!.parent === b.link || links[b.link]!.parent === a.link) return null;
  }
  const solid = (depth: number, statement: number): IPairLaw => ({ type: "solid", isFirstInside: false, gap: -depth, slack, statement });
  const clear = (margin: number, statement: number): IPairLaw => ({ type: "clear", isFirstInside: false, gap: margin + drawnOut(staging, a, b), slack, statement });

  const meeting: IPairMeeting | undefined = meetings.filter(({ a: one, b: other, bodiesA, bodiesB }) =>
    (contains(one, bodiesA, a) && contains(other, bodiesB, b)) || (contains(one, bodiesA, b) && contains(other, bodiesB, a))).at(-1);
  if (meeting) {
    const { law, statement } = meeting;
    if (law.type === "pass") return null;
    if (law.type !== "clear") return solid(law.type === "solid" ? (law.depth ?? slack) : slack, statement);
    const margin: number | undefined = law.margin ?? clearance?.margin;
    return margin === undefined ? "clearance" : clear(margin, statement);
  }
  const joined: readonly ITouch[] = touches.filter((one) => (names(one.a, a) && names(one.b, b)) || (names(one.a, b) && names(one.b, a)));
  if (joined.length > 0) return solid(Math.max(slack, ...joined.map(({ depth }) => depth)), -1);
  return clearance ? clear(clearance.margin, -1) : "clearance";
}

/** How far the drawn surfaces of both links stand out of their solids together, or 0 where one does not state it. */
function drawnOut({ bodies }: IAutoMovieResolvedStaging, a: ISolidUnit, b: ISolidUnit): number {
  const [one, other] = [a, b].map(({ body, link }) => {
    const { links, rig } = bodies[body]!.rig;
    return rig.links.find(({ id }) => id === links[link]!.id)!.drawn;
  });
  return one === undefined || other === undefined ? 0 : one + other;
}

function holds({ links, solids }: IRigParts, { link, numbers }: ISolidUnit): boolean {
  return links.includes(link) || numbers.every((number) => solids.includes(number));
}

function contains(set: IAutoMovieResolvedSet, bodies: ReadonlySet<number>, { body, link, numbers }: ISolidUnit): boolean {
  const own = set.parts.find((part) => part.body === body);
  return own ? own.links.includes(link) || numbers.every((number) => own.solids.includes(number)) : bodies.has(body);
}

function names(links: readonly ITouchLink[], { body, link }: ISolidUnit): boolean {
  return links.some((one) => one.body === body && one.link === link);
}
