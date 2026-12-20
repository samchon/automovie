import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionFrameTargetSite as Site,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";

type Support = Extract<IHumanAction.Part, { type: "support" }>;
type Contact = NonNullable<Support["props"]["contacts"]>[number];

export interface IMountLeg {
  readonly side: Side;
  readonly leave: number;
  readonly land: number;
  readonly lift: number;
  readonly peg: Site;
  readonly flank?: Site;
}

interface IWindows {
  readonly seat: Site;
  readonly legs: readonly IMountLeg[];
}

function site(contact?: Contact): Site | undefined {
  const target = contact?.target;
  return target && "type" in target && target.type === "site" && !target.along && target.site
    ? target : undefined;
}

export function mountWindows(row: Reader.IAction, { props }: Support): Result<IWindows, Finding, null> {
  const { interval: { start, end: stop }, action, performer } = row;
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const end = times.get("end");
  const fail = (kind: string, field: string, reason: string) => motionFailure("motion.mount", kind, action,
    "a seated transfer with explicit ground release, lift and landing", reason, [performer, action, field]);
  if (end === undefined || times.get("start") !== start || !(start < stop && stop <= end && end - start <= Number.MAX_VALUE))
    return fail("timing", "interval", "The played interval must be a prefix of the transfer.");
  const { contacts } = props;
  if (row.entryBase !== "seated" || row.overlay !== null || (props.ends && props.ends !== "seated") ||
      !contacts || props.balance !== "free" || props.keys?.length || props.flights?.length || props.selfContacts?.length ||
      contacts.some((c) => c.strideFor !== undefined || c.load || c.friction !== undefined || (c.kind && c.kind !== "bear")))
    return fail("service", "support", "The transfer needs a seated entry and one freely carried pelvis.");
  const begins = (c: Contact) => c.start === undefined ? start : times.get(c.start);
  const finishes = (c: Contact) => c.end === undefined ? end : times.get(c.end);
  const pelvis = contacts.find(({ effector }) => effector.type === "pelvis" && (!effector.point || effector.point === "seat"));
  const seat = site(pelvis);
  if (!pelvis || !seat?.entity || seat.entity === performer || begins(pelvis) !== start ||
      finishes(pelvis) !== end || pelvis.lift !== undefined)
    return fail("reference", "seat", "One named seat must bear the pelvis throughout the transfer.");
  const paired: boolean = contacts.some(({ effector }) => effector.type === "region");
  if (contacts.length !== (paired ? 7 : 5))
    return fail("conflict", "contacts", "Expected one seat, two sole transfers and any flank contacts in pairs.");
  const names = new Set([seat.site]);
  const legs: IMountLeg[] = [];
  for (const side of ["left", "right"] as const) {
    const sole = contacts.filter(({ effector }) => effector.type === "foot" && effector.side === side &&
      (!effector.point || effector.point === "sole"));
    const ground = sole.find((c) => !c.target);
    const rest = sole.find((c) => c.target);
    const peg = site(rest);
    if (!ground || !rest || !peg || peg.entity !== seat.entity || names.has(peg.site))
      return fail("reference", side, "Each sole must leave the ground for its own rest on the carrier.");
    names.add(peg.site);
    const leave = finishes(ground), land = begins(rest);
    if (leave === undefined || land === undefined || begins(ground) !== start || finishes(rest) !== end ||
        !(start <= leave && leave < land && land < end))
      return fail("timing", side, "The swing and the following plant both need positive time.");
    const lift = ground.lift ?? rest.lift;
    if (lift === undefined || !(lift >= 0 && lift <= Number.MAX_VALUE) ||
        (rest.lift !== undefined && rest.lift !== lift))
      return fail("range", side, "Specify one representable sole lift in metres.");
    const region = side === "left" ? "thighInnerLeft" : "thighInnerRight";
    const thigh = contacts.find(({ effector }) => effector.type === "region" && effector.region === region);
    const flank = site(thigh);
    if (paired) {
      if (!thigh || !flank || flank.entity !== seat.entity || names.has(flank.site) ||
          begins(thigh) !== land || finishes(thigh) !== end || thigh.lift !== undefined)
        return fail("reference", region, "Each inner thigh must meet its own flank from sole touchdown.");
      names.add(flank.site);
    }
    legs.push({ side, leave, land, lift, peg, flank });
  }
  return { success: true, value: { seat, legs } };
}
