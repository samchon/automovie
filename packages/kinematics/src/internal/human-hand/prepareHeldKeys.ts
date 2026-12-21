import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { prepareDigitSolver } from "../human-digit/prepareDigitSolver";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { handSite } from "../human-goals/handSite";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { admitHandCustody } from "./admitHandCustody";
import { digitChains } from "./digitChains";
import { handPrecision } from "./handPrecision";
import { heldPad } from "./heldPad";
import type { prepareHandKeys } from "./prepareHandKeys";

/** A rigid grip carries both stops. Solve the pad once in the entered wrist frame. */
export function prepareHeldKeys(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "handDriveHeld" }>["props"],
  times: ReadonlyMap<string, number>,
  entry: Reader.ISubject,
  entered: readonly IAutoMovieJointPose[],
  pinch?: { length: number; width: number },
): ReturnType<typeof prepareHandKeys> {
  const { prop, side, by, start, time, holdEnd, end } = props;
  const custody = admitHandCustody(context, row, props);
  if (!custody.success) return custody;
  const rig = context.rigs.get(row.performer);
  const from = times.get(start), to = times.get(time);
  if (!rig?.resolve || !rig.skeleton || !custody.value || from === undefined || to === undefined ||
      to > row.interval.end)
    return motionFailure("motion.hand", "service", prop, "a held joint with a visible forward stop",
      "The pad needs the entered wrist and the joint's full excursion.", [row.action, prop]);
  const pose = { skeleton: rig.skeleton.id, root: null, joints: [...entered] };
  const bones = rig.resolve(pose);
  const grip = rigSite(rig, bones, custody.value.site);
  const digit = heldPad(by.digit);
  const pad = rigSite(rig, bones, handSite(side, digit));
  const root = grip && Rigid.prepareCompose(grip)(custody.value.frame);
  const opening = root && context.props.drives?.at(prop, by.site, { filmSecond: from }, root);
  const stop = root && context.props.drives?.at(prop, by.site, { filmSecond: to }, root);
  if (!opening || !stop || !pad)
    return motionFailure("motion.hand", "reference", by.site, "the moving contact and the entered pad",
      "The held digit cannot read both stops on this prop.", [row.action, prop, by.site]);
  // Fall back to the endpoint budget used by prepareLimbFit only in the
  // absence of a more specific contact.point on this action.
  const precision = row.defaults.some((item) => item.key === "contact.point") ? handPrecision(row) : undefined;
  if (precision && !precision.success) return precision;
  const tolerance = precision?.value.metres ?? 0.001;
  const solver = prepareDigitSolver(rig, side, digit, tolerance);
  if (!solver.success) return solver;
  const local = Rigid.prepareLocalPoint(opening)(pad.position);
  const material = [local];
  // A measured pinch has two faces and a finite run along its local X.
  // Bind one material point reachable at both stops. A free offset outside
  // the grip otherwise sweeps the pad around a fictitious lever arm.
  if (pinch) {
    const { length, width } = pinch;
    material.length = 0;
    const extent = length / 2;
    const near = local.y < 0 ? -width / 2 : width / 2;
    for (const x of new Set([Math.max(-extent, Math.min(extent, local.x)), 0, -extent, extent]))
      for (const y of [near, -near]) material.push({ x, y, z: 0 });
    const clampedZ = Math.max(-extent, Math.min(extent, local.z));
    for (const z of new Set([clampedZ, 0, -extent, extent])) {
      for (const x of new Set([Math.max(-extent, Math.min(extent, local.x)), 0, -extent, extent])) {
        material.push({ x, y: 0, z });
      }
    }
  }
  const open = Rigid.preparePoint(opening);
  const closed = Rigid.preparePoint(stop);
  let residual = Infinity;
  let entryFit: readonly IAutoMovieJointPose[] | undefined;
  let stopFit: readonly IAutoMovieJointPose[] | undefined;
  for (const point of material) {
    const first = point === local ? undefined : solver.value(pose, open(point));
    if (first && first.residual > tolerance) {
      residual = Math.min(residual, first.residual);
      continue;
    }
    const initial = new Map(entered.map((joint) => [joint.bone, joint]));
    for (const joint of first?.joints ?? []) initial.set(joint.bone, joint);
    const last = solver.value({ ...pose, joints: [...initial.values()] }, closed(point));
    residual = Math.min(residual, last.residual);
    if (last.residual <= tolerance) {
      entryFit = first?.joints;
      stopFit = last.joints;
      break;
    }
  }
  if (!stopFit)
    return motionFailure("motion.hand", "reach", residual, `at most ${tolerance} m of pad error`,
      "No material point on the grip is reachable at both stops.", [row.action, prop, by.site]);
  function angles(fit: readonly IAutoMovieJointPose[]): IAutoMovieMotionHumanPosture["joints"] {
    const result: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of fit) result[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    return result;
  }
  const joints = angles(stopFit);
  const initial = angles(entryFit ?? []);
  function key(at: string, angles: typeof joints): IAutoMovieMotionHumanPartPoseKeys.IKey<string> {
    return { time: at, stop: true, posture: {
      root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints: angles,
    } };
  }
  const keys = [key(start, initial), key(time, joints)];
  if (entryFit && (times.get("start") ?? from) < from) keys.unshift(key("start", {}));
  if (to !== times.get(holdEnd)) keys.push(key(holdEnd, joints));
  keys.push(key(end, initial));
  const track = poseKeys(row, { frame: "entry", channels: [`${side}Hand`], keys }, entry.root, entered,
    digitChains(side)[by.digit], Sampling.prepareMinimumJerk());
  // Detect overflow in curve rate arithmetic.
  if (!track || [...track.rates.values()].some((rate) => Math.abs(rate) === Infinity))
    return motionFailure("motion.hand", "timing", time, "a representable drive and return",
      "The digit curve has invalid timing or rates.", [row.action, prop]);
  return { success: true, value: track };
}
