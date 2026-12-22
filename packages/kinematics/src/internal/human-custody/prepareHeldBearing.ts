import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { supportSwing } from "../human-support/supportSwing";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IHold } from "./IHold";

interface ITransfer {
  start: number;
  swing: NonNullable<ReturnType<typeof supportSwing>>;
}

/** Advance a material bearing between consecutive plants of one held body. */
export function prepareHeldBearing(
  context: ICustodyAction,
  contacts: readonly Base.ISupportContact<string>[],
  held: ReadonlyMap<string, IHold>,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row, times, base } = context;
  const { performer, action } = row;
  const stop: number = row.interval.end;
  const first = contacts[0]!;
  const fail = (reason: string, index: number, kind = "service") =>
    motionFailure("motion.support", kind, action, "a held bearing with ordered plant and load intervals",
      reason, ["contacts", index]);
  if (first.effector.type !== "held") return fail("Missing material bearing.", 0);
  const { prop, site } = first.effector;
  const hold = held.get(prop);
  const tip = site === undefined ? undefined : context.props.sites.get(prop)?.get(site);
  const start = first.end === undefined ? undefined : times.get(first.end);
  const path = hold?.paths.at(-1);
  if (!hold || !tip || !path || hold.performer !== performer || first.target || first.start !== undefined ||
      first.load || start === undefined || path.stop !== start || hold.grips.some((g) => g.start !== start))
    return fail("The first departure needs a measured tip and simultaneous grip.", 0, "reference");
  const owner = base(performer, { filmSecond: row.entry });
  const exit = base(performer, { filmSecond: stop, side: "left" });
  if (!owner || !exit) return fail("Missing performer at entry or exit.", 0, "reference");
  const entry: Frame = path.at(start, owner);
  const course = context.props.bearingCourses?.get(row);
  const parent = Rigid.prepareParent(tip);
  const transfers: ITransfer[] = [];
  const loads: { start: number; end: number; share: number }[] = [];
  /** The spans in which the tip stands, and so the hand with it. */
  const plants: IAutoMovieMotionInterval[] = [{ start, end: start }];
  let from: Frame = Rigid.prepareCompose(entry)(tip);
  let leave: number = start;
  for (const [i, contact] of contacts.entries()) {
    const { effector, target, lift, load } = contact;
    const liftValid = lift === undefined || lift >= 0;
    if (effector.type !== "held" || effector.prop !== prop || effector.site !== site ||
        contact.strideFor !== undefined || contact.friction !== undefined ||
        (contact.kind && contact.kind !== "bear") || !liftValid)
      return fail("Expected one rigid contact site with a finite lift.", i);
    if (i === 0) continue;
    const land = contact.start === undefined ? undefined : times.get(contact.start);
    const until = times.get(contact.end ?? "end");
    if (land !== undefined && until !== undefined && leave < land && land <= until && until <= stop) {
      // Ordered bearing plant interval.
    } else return fail("The move or plant lies outside the action.", i, "timing");
    if (!target || !("type" in target) || target.type === "seat")
      return fail("A landing needs a material frame.", i);
    if (course) {
      const match = course.transfers[i - 1];
      if (course.prop !== prop || match?.start !== leave || match.end !== land)
        return fail("The grip and supporting cuff need the same transfer.", i);
    } else {
      const placed = context.resolve(target, entry, prop, owner, row.entry);
      if (!placed.success) return placed;
      const clearance = contacts[i - 1]!.lift ?? lift;
      const swing = clearance === undefined ? undefined : supportSwing(from, placed.value, leave, land, clearance);
      if (!swing) return fail("Missing or unrepresentable bearing clearance.", i, "range");
      transfers.push({ start: leave, swing });
      from = placed.value;
    }
    leave = until;
    plants.push({ start: land, end: until });
    if (load) {
      const a = load.start === undefined ? land : times.get(load.start);
      const b = load.end === undefined ? until : times.get(load.end);
      if (a !== undefined && b !== undefined && land <= a && a < b && b <= until) {
        // Ordered load window within plant.
      } else return fail("The load must lie within its plant.", i, "timing");
      if (load.share > 0 && load.share < 1) {
        // Admitted unit weight share.
      } else return fail("Invalid weight share.", i, "range");
      // Newly closed grips share the declared support load equally.
      loads.push({ start: a, end: b, share: load.share / hold.grips.length });
    }
  }
  if (leave !== stop || !(course?.transfers ?? transfers).length) return fail("Missing terminal plant.", contacts.length - 1);
  const carried: Frame = Rigid.prepareRelative(exit.root)(course?.at(stop) ?? parent(from));
  hold.paths.push({
    action, start, stop,
    kept: course ? [{ start, end: stop }] : plants,
    bend: course?.bend,
    at(second, actor) {
      if (second > stop) return Rigid.prepareCompose(actor.root)(carried);
      if (course) return course.at(second);
      let lo: number = 0, hi: number = transfers.length;
      while (hi - lo > 1) {
        const mid: number = Math.floor((lo + hi) / 2);
        if (transfers[mid]!.start <= second) lo = mid;
        else hi = mid;
      }
      return parent(transfers[lo]!.swing(second).frame);
    },
  });
  hold.loads = loads;
  hold.requiredUntil = stop;
  return { success: true, value: null };
}
