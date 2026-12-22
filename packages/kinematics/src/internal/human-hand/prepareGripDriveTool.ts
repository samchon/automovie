import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { targetMount } from "../human-goals/targetMount";
import { motionFailure } from "../motion/motionFailure";
import { prepareHandVisit } from "./prepareHandVisit";

interface IToolDriveTrack {
  readonly arm: IGoalTrack;
  readonly contacts: readonly Reader.IContact[];
}

/**
 * Prepare the way of a hand that works a fastener with a tool.
 *
 * The working end of the tool comes straight down onto the fastener along the
 * way out of it, stays on it while it turns and leaves the same way.
 */
export function prepareGripDriveTool(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDriveTool" }>["props"],
): IAutoMovieResult<IToolDriveTrack, IAutoMovieCompilerFinding, null> {
  const { target, tool, side, clearance } = props;
  const { performer, entry: start } = row;
  if (clearance < 0) return motionFailure("motion.grip", "range", clearance, "a nonnegative clearance in metres",
    "The tool approach clearance is invalid.", ["clearance"]);
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const close: number | undefined = times.get(props.time);
  const open: number | undefined = times.get(props.holdEnd);
  const back: number | undefined = times.get(props.end);
  if (close === undefined || open === undefined || back === undefined || start >= close || close >= open || open >= back)
    return motionFailure("motion.grip", "timing", props.end, "ordered engage, turn and return instants",
      "The tool must engage before turning and finish before returning.", ["end"]);
  const stop: number = Math.min(back, row.interval.end);
  const custody = context.custody?.find((item) => item.prop === tool.prop && item.carrier === performer &&
    item.bone === `${side}Hand` && !item.moving && item.interval.start <= start && item.interval.end >= stop);
  if (!custody) return motionFailure("motion.grip", "reference", tool.prop, "a tool held by the operating hand",
    "The operating hand does not hold the named tool throughout the drive.", ["tool", "prop"]);
  const grip = context.rigs.get(performer)?.sites.get(side === "left" ? "gripLeft" : "gripRight");
  const working: Frame | undefined = context.props.sites.get(tool.prop)?.get(tool.site);
  if (!grip || grip.bone !== `${side}Hand` || !working)
    return motionFailure("motion.grip", "reference", tool.site, "a measured hand grip and tool working site",
      "The held tool or hand has no measured socket.", ["tool", "site"]);
  if (!context.props.drives?.has(target.entity))
    return motionFailure("motion.grip", "reference", target.entity, "a driven fastener prop",
      "No articulation carries this fastener target.", ["target", "entity"]);

  const fastener = (instant: Reader.IInstant): Frame | undefined => {
    const root: Frame | undefined = mountedProp(context, target.entity, instant, new Set());
    return (root && context.props.drives?.at(target.entity, target.site, instant, root)) ??
      context.props.carrier?.(target.entity, target.site, instant);
  };
  const met: Frame | undefined = fastener({ filmSecond: close });
  const owner: Reader.ISubject | undefined = context.base(performer, { filmSecond: close });
  if (!met || !owner) return motionFailure("motion.grip", "reference", target.site, "a live fastener contact frame",
    "The fastener contact cannot be read at engagement.", ["target", "site"]);
  let held: Frame = custody.frame;
  if (context.regrip) {
    // A tool that was in the hand from the start is held as the fastener wants it.
    const root = Rigid.prepareParent(working);
    const later: Frame | undefined = fastener({ filmSecond: open, side: "left" });
    const taken = context.regrip(custody, owner, [{ time: close, pose: root(met) },
      ...later ? [{ time: open, pose: root(later) }] : []]);
    if (!taken.success) return taken;
    held = taken.value.frame;
  }
  const tip: Frame = Rigid.prepareCompose(grip.frame)(Rigid.prepareCompose(held)(working));
  const toWrist = Rigid.prepareParent(tip);
  const visit = prepareHandVisit({
    context, row, side, held: tool.prop, start, arrival: close, release: open, back,
    contact: () => tip.position, free: () => ({ share: 1, motions: [] }),
    ...(clearance > 0 ? { passage: Q.rotateVector(tip.rotation, { x: 0, y: clearance, z: 0 }) } : {}),
    on: (instant) => targetMount(context, target, instant, performer),
    place(instant) {
      const frame: Frame | undefined = fastener(instant);
      return frame ? toWrist(frame) : null;
    },
  });
  return visit.success ? { success: true, value: { arm: visit.value, contacts: [] } } : visit;
}

/** Where a prop stands that may be mounted on another one, which may be mounted in turn. */
function mountedProp(
  context: IGoalContext,
  id: string,
  instant: Reader.IInstant,
  seen: Set<string>,
): Frame | undefined {
  if (seen.has(id)) return undefined;
  seen.add(id);
  const t: number = instant.filmSecond;
  const left: boolean = instant.side === "left" || (instant.side === undefined && t === context.terminal);
  const mount = context.custody?.find((item) => item.prop === id && !item.moving && item.bone === null &&
    (left ? item.interval.start < t && t <= item.interval.end : item.interval.start <= t && t < item.interval.end));
  if (!mount) return context.props.placed?.(id, instant) ?? context.declarations.get(id)?.frame;
  const parent: Frame | undefined = mountedProp(context, mount.carrier, instant, seen);
  if (!parent) return undefined;
  const site: Frame | undefined = context.props.sites.get(mount.carrier)?.get(mount.site);
  const socket: Frame | undefined = context.props.drives?.has(mount.carrier)
    ? context.props.drives.at(mount.carrier, mount.site, instant, parent) : site && Rigid.prepareCompose(parent)(site);
  return socket && Rigid.prepareCompose(socket)(mount.frame);
}
