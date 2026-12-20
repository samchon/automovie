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
  // Preserve the material offset of the pad on the moving part. A ring
  // or a stick carries its position without prescribing its normal.
  const local = Rigid.preparePoint(Rigid.inverse(opening))(pad.position);
  const target = Rigid.preparePoint(stop)(local);
  // Fall back to the endpoint budget used by prepareLimbFit only in the
  // absence of a more specific contact.point on this action.
  const precision = row.defaults.some((item) => item.key === "contact.point") ? handPrecision(row) : undefined;
  if (precision && !precision.success) return precision;
  const tolerance = precision?.value.metres ?? 0.001;
  const solver = prepareDigitSolver(rig, side, digit, tolerance);
  if (!solver.success) return solver;
  const fit = solver.value(pose, target);
  if (!(fit.residual <= tolerance))
    return motionFailure("motion.hand", "reach", fit.residual, `at most ${tolerance} m of pad error`,
      "The entered pad cannot follow the articulation to its stop.", [row.action, prop, by.site]);
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of fit.joints) joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  function key(at: string, angles: typeof joints): IAutoMovieMotionHumanPartPoseKeys.IKey<string> {
    return { time: at, stop: true, posture: {
      root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints: angles,
    } };
  }
  const keys = [key(start, {}), key(time, joints)];
  if (to !== times.get(holdEnd)) keys.push(key(holdEnd, joints));
  keys.push(key(end, {}));
  const track = poseKeys(row, { frame: "entry", channels: [`${side}Hand`], keys }, entry.root, entered,
    digitChains(side)[by.digit], Sampling.prepareMinimumJerk());
  if (!track || [...track.rates.values()].some((rate) => !Number.isFinite(rate)))
    return motionFailure("motion.hand", "timing", time, "a representable drive and return",
      "The digit curve has invalid timing or rates.", [row.action, prop]);
  return { success: true, value: track };
}
