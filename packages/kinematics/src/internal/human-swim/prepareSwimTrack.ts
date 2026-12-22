import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding, IAutoMovieJointPose, IAutoMovieResult, IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { TREAD_RHYTHM } from "./TREAD_RHYTHM";
import { prepareWaterPose } from "./prepareWaterPose";
import { surfaceStroke } from "./surfaceStroke";

/**
 * Veloren e9bd5eb voxygen/anim/src/character/swim.rs:50-71,161-189.
 * Transfer the shoulder oscillation and opposed ankle travel onto the
 * measured chains. Project fore-aft ankle excursion onto the hip circle.
 */
export function prepareSwimTrack(
  { row }: IHumanAction, { props }: Extract<IHumanAction.Part, { type: "swim" }>,
  rig: IRig, entry: Frame, times: ReadonlyMap<string, number>, entered?: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { cycles } = props;
  const rhythm = props.rhythm ?? (props.stroke === "treadWater" ? TREAD_RHYTHM : undefined);
  const named = rhythm === undefined ? surfaceStroke(props.stroke) : undefined;
  const fail = (reason: string) => motionFailure("motion.swim", "reference", row.action,
    "a measured swimmer and ordered stroke events", reason);
  if ((!rhythm && !named) || !cycles || !rig.resolve || !rig.skeleton || (rhythm && !rig.stature))
    return fail("The swimmer has no articulated reference pose.");
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  const chest = bones[Index.chest]?.worldPosition;
  const pelvis = bones[Index.hips]?.worldPosition;
  if (!chest || !pelvis) return fail("The waterline needs the hip and chest joints.");
  const water: number = props.water ?? entry.position.y + chest.y;
  const knots: number[] = [];
  for (let i: number = 0; i <= cycles; ++i) {
    const time = times.get(i === cycles ? "relax" : "stroke" + (i + 1));
    if (time === undefined || (i > 0 && time <= knots[i - 1]!)) return fail("The cycle boundaries overlap.");
    knots.push(time);
  }
  if (knots[0] !== times.get(props.start) || knots[cycles] !== times.get(props.end))
    return fail("The stroke events must cover the swim window.");
  function phase(time: number): number {
    let low: number = 0;
    let high: number = knots.length - 1;
    while (high - low > 1) {
      const mid: number = Math.floor((low + high) / 2);
      if (time < knots[mid]!) high = mid;
      else low = mid;
    }
    const u: number = (time - knots[low]!) / (knots[high]! - knots[low]!);
    return u <= 0 || u >= 1 ? 0 : 2 * Math.PI * u;
  }
  function track(pitch: number, height: number, joints: (phase: number) => IAutoMovieJointPose[]):
    IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    const at = prepareWaterPose({ entry, entered, pelvis: pelvis!, pitch, height, start: knots[0]!, settled: knots[1]!,
      joints: (time) => joints(phase(time)) });
    if (!at) return fail("The entered body lies on its side and has no heading.");
    return { success: true, value: { contacts: [], footfalls: [],
      airborne: [{ start: knots[0]!, end: knots.at(-1)! }], knots, at } };
  }
  if (named) return track(named.pitchDeg, named.pitchDeg === 0 ? water - chest.y : water, named.joints);
  const activeRhythm = rhythm!;
  const { sweep, alternate, kick } = activeRhythm;
  const reach: number = rig.stature! * kick.excursion;
  const legs: number[] = [];
  for (const side of ["left", "right"] as const) {
    const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
    const ankle = bones[Index[`${side}Foot`]]?.worldPosition;
    if (!hip || !ankle || !bones[Index[`${side}UpperArm`]]) return fail("Missing shoulder, hip or ankle.");
    const length: number = V.distance(hip, ankle);
    if (length <= reach) return fail("The kick exceeds the measured leg length.");
    legs.push(reach / length);
  }
  return track(0, water - chest.y, (cycle) => {
    const wave = (signal: typeof kick | typeof sweep | typeof alternate) =>
      Math.sin(cycle * signal.beats + signal.phase);
    const arm: number = sweep.bias + sweep.amplitude * wave(sweep);
    const split: number = alternate.amplitude * wave(alternate);
    const beat: number = wave(kick);
    return (["left", "right"] as const).flatMap((side, i) => {
      const sign: number = i === 0 ? 1 : -1;
      return [
        { bone: `${side}UpperArm` as const, flexion: (arm + sign * split) / Q.DEG2RAD, abduction: 15, twist: 0 },
        { bone: `${side}UpperLeg` as const, flexion: Math.asin(sign * beat * legs[i]!) / Q.DEG2RAD, abduction: 6, twist: 0 },
      ];
    });
  });
}
