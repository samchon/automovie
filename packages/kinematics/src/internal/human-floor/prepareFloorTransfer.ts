import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";

/** Interpolate the pelvis, since the root origin may be a stature away after a turn. */
export function prepareFloorTransfer(
  start: number, end: number, from: ITravelPose, to: ITravelPose, hip: Vector,
) {
  const turn = Q.prepareSlerp(from.root.rotation, to.root.rotation);
  const a = Rigid.preparePoint(from.root)(hip);
  const delta = V.subtract(Rigid.preparePoint(to.root)(hip), a);
  const entered = new Map(from.joints.map((j) => [j.bone, j]));
  const joints = to.joints.map((joint) => {
    const { bone } = joint;
    const before = entered.get(bone), rest = AutoMovieHumanoidRestFrame[bone];
    const axis = (key: "flexion" | "abduction" | "twist") => {
      const x = before?.[key] ?? rest?.[key]?.neutral ?? 0;
      const change = (joint[key] ?? x) - x;
      return (u: number) => x + u * change;
    };
    const flexion = axis("flexion"), abduction = axis("abduction"), twist = axis("twist");
    return (u: number) => ({ bone, flexion: flexion(u), abduction: abduction(u), twist: twist(u) });
  });
  const jerk = Sampling.prepareMinimumJerk();
  return (second: number): ITravelPose => {
    if (second <= start) return from;
    if (second >= end) return to;
    const u = jerk.share((second - start) / (end - start));
    const rotation = turn(u);
    const position = V.subtract(V.addScaled(a, delta, u), Q.rotateVector(rotation, hip));
    return { root: { position, rotation }, joints: joints.map((read) => read(u)), limbs: {},
      velocity: null, angularVelocity: { x: 0, y: 0, z: 0 } };
  };
}
