import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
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
import { jointAngles } from "./jointAngles";
import type { prepareHandKeys } from "./prepareHandKeys";

/**
 * Prepare the digit that works a joint of the prop in its own hand.
 *
 * The grip is rigid, so everything happens in the hand. The digit stays on one
 * point of the moving part from one stop to the other: where its pad already is,
 * or, on a measured strip, the point of the strip that is nearest to the pad.
 *
 * @param pinch The strip that is pinched, its length along X and its width across the two faces.
 */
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
  const precision = row.defaults.some((item) => item.key === "contact.point") ? handPrecision(row) : undefined;
  if (precision && !precision.success) return precision;
  const solver = prepareDigitSolver(rig, side, digit, precision?.value.metres ?? Film.FILM_REFINEMENT);
  if (!solver.success) return solver;

  const near: Vector = Rigid.prepareLocalPoint(opening)(pad.position);
  const point: Vector = pinch ? {
    x: Math.max(-pinch.length / 2, Math.min(pinch.length / 2, near.x)),
    y: near.y < 0 ? -pinch.width / 2 : pinch.width / 2,
    z: 0,
  } : near;
  const first: readonly IAutoMovieJointPose[] = pinch ? solver.value(pose, Rigid.preparePoint(opening)(point)).joints : [];
  const taken: ReadonlySet<string> = new Set(first.map(({ bone }) => bone));
  const last: readonly IAutoMovieJointPose[] = solver.value(
    { ...pose, joints: [...entered.filter(({ bone }) => !taken.has(bone)), ...first] },
    Rigid.preparePoint(stop)(point)).joints;

  const key = (at: string, joints: IAutoMovieMotionHumanPosture["joints"]): IAutoMovieMotionHumanPartPoseKeys.IKey<string> =>
    ({ time: at, stop: true, posture: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints } });
  const open = jointAngles(first), closed = jointAngles(last);
  const keys = [key(start, open), key(time, closed)];
  if (pinch && (times.get("start") ?? from) < from) keys.unshift(key("start", {}));
  if (to !== times.get(holdEnd)) keys.push(key(holdEnd, closed));
  keys.push(key(end, open));
  const track = poseKeys(row, { frame: "entry", channels: [`${side}Hand`], keys }, entry.root, entered,
    digitChains(side)[by.digit], Sampling.prepareMinimumJerk());
  // Detect overflow in curve rate arithmetic.
  if (!track || [...track.rates.values()].some((rate) => Math.abs(rate) === Infinity))
    return motionFailure("motion.hand", "timing", time, "a representable drive and return",
      "The digit curve has invalid timing or rates.", [row.action, prop]);
  return { success: true, value: track };
}
