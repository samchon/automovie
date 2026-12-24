import {
  AutoMovieGeometryBoneIndex as Index,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartSwim,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { prepareWaterPose } from "./prepareWaterPose";
import { surfaceStroke } from "./surfaceStroke";

/**
 * Hold the swimmer at the water and move the joints through each cycle, from the
 * declared rhythm or the named stroke.
 */
export function prepareSwimTrack(
  { row }: IHumanAction, { props }: Extract<IHumanAction.Part, { type: "swim" }>,
  rig: IRig, entry: Frame, times: ReadonlyMap<string, number>, entered?: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { cycles, rhythm } = props;
  const named = rhythm === undefined ? surfaceStroke(props.stroke) : undefined;
  const fail = (reason: string) => motionFailure(
    "motion.swim",
    "reference",
    row.action,
    "a measured swimmer and ordered stroke events",
    reason,
  );
  if ((!rhythm && !named) || !cycles || !rig.resolve || !rig.skeleton)
    return fail("The swimmer has no articulated reference pose.");
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  const chest = bones[Index.chest]?.worldPosition;
  const pelvis = bones[Index.hips]?.worldPosition;
  if (!chest || !pelvis)
    return fail("The waterline needs the hip and chest joints.");
  const water: number = props.water ?? entry.position.y + chest.y;
  const knots: number[] = [];
  for (let i: number = 0; i <= cycles; ++i) {
    const time = times.get(i === cycles ? "relax" : "stroke" + (i + 1));
    if (time === undefined || (i > 0 &&
      time <= knots[i -
      1]!))
      return fail("The cycle boundaries overlap.");
    knots.push(time);
  }
  if (
    knots[0] !== times.get(props.start) ||
    knots[cycles] !== times.get(props.end)
  )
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
    const at = prepareWaterPose({
      entry,
      entered,
      pelvis: pelvis!,
      pitch,
      height,
      start: knots[0]!,
      settled: knots[1]!,
      joints: (time) => joints(phase(time)),
    });
    if (!at)
      return fail("The entered body lies on its side and has no heading.");
    return {
      success: true,
      value: {
        contacts: [],
        footfalls: [],
        airborne: [{ start: knots[0]!, end: knots.at(-1)! }],
        knots,
        at,
      },
    };
  }
  if (named)
    return track(named.pitchDeg, named.pitchDeg === 0 ? water - chest.y : water, named.joints);
  const moved: Set<string> = new Set();
  for (const { bone } of rhythm!.joints) {
    if (!bones[Index[bone]]) return fail(`The swimmer has no ${bone} joint.`);
    if (moved.has(bone)) return fail(`The rhythm names ${bone} twice.`);
    moved.add(bone);
  }
  return track(0, water - chest.y, (cycle) =>
    rhythm!.joints.map(({ bone, flexion, abduction, twist }) => ({
      bone,
      flexion: angle(flexion, cycle),
      abduction: angle(abduction, cycle),
      twist: angle(twist, cycle),
    })),
  );
}

function angle(
  signal: IAutoMovieMotionHumanPartSwim.ISignal | undefined,
  cycle: number,
): number | null {
  if (!signal) return null;
  return (signal.waves ?? []).reduce((sum, { beats, phase, amplitude }) =>
    sum + amplitude * Math.sin(cycle * beats + phase), signal.mean);
}
