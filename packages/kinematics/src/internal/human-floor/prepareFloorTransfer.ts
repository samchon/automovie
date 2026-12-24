import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";
import type { IRig } from "../performance/retainedRigs";
import { prepareFloorCurve } from "./prepareFloorCurve";

/** Interpolate the pelvis, since the root origin may be a stature away after a turn. */
export function prepareFloorTransfer(
  start: number, end: number, from: ITravelPose, to: ITravelPose, hip: Vector,
  clearance?: {
    readonly rig: IRig;
    readonly floor: number;
    /** Bones that bear at a place of their own. Their solids do not lift the pelvis. */
    readonly borne?: ReadonlySet<Bone>;
    /**
     * Keep the lowest solid at the depth that it has at both ends, so the body goes down on
     * what touches the floor. Only a solid below the floor lifts the pelvis when absent.
     */
    readonly borneThrough?: boolean;
  },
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
    const flexion = axis("flexion"), abduction = axis("abduction"), twist = axis(
      "twist",
    );
    return {
      bone,
      read: (u: number): IAutoMovieJointPose => ({
        bone,
        flexion: flexion(u),
        abduction: abduction(u),
        twist: twist(u),
      }),
    };
  });
  const jerk = Sampling.prepareMinimumJerk();
  const rig = clearance?.rig;
  const geometry = rig?.geometry ?? rig?.segments ?? rig?.profile;
  // Use the same measured supporting feature as the terminal stance.
  // A pelvis chord can pass through the ground when the body turns.
  // Evaluate the lowest point of each posed solid, including the toes,
  // instead of lifting the pelvis on a fixed progress schedule.
  const solids = geometry?.segments.flatMap((segment) =>
    clearance?.borne?.has(segment.bone as Bone)
      ? []
      : segment.shapes.map((shape) => ({
          index: Index[segment.bone as Bone],
          lowest: Physics.preparePhysicalShapeBoundsLowest(shape),
        })),
  );
  function interpolate(u: number) {
    const rotation = turn(u);
    const center = V.addScaled(a, delta, u);
    const position = V.subtract(center, Q.rotateVector(rotation, hip));
    const pose = joints.map(({ read }) => read(u));
    return { position, rotation, pose };
  }
  const resolve = rig?.resolve, skeleton = rig?.skeleton?.id;
  function depth(u: number, floor: number): number {
    const { position, rotation, pose } = interpolate(u);
    const bones = resolve!({ skeleton: skeleton!, root: null, joints: pose });
    const world = Rigid.prepareCompose({ position, rotation });
    let lowest = Infinity;
    for (const solid of solids!) {
      const bone = bones[solid.index];
      if (bone)
        lowest = Math.min(lowest, solid.lowest(world(Rigid.bone(bone))));
    }
    return lowest < Infinity ? floor - lowest : 0;
  }
  const lifted = clearance && solids?.length && resolve && skeleton
    ? clearance
    : undefined;
  const ends = lifted?.borneThrough
    ? [depth(0, lifted.floor), depth(1, lifted.floor)] as const
    : undefined;
  const lift = lifted && prepareFloorCurve((u) => ({
    height: ends ? depth(u, lifted.floor) - ends[0] * (1 - u) - ends[1] * u : Math.max(0, depth(u, lifted.floor)),
    angle: 0 }));
  return (second: number): ITravelPose => {
    if (second <= start) return from;
    if (second >= end) return to;
    const u = jerk.share((second - start) / (end - start));
    const { position, rotation, pose } = interpolate(u);
    if (lift) position.y += lift(u).height;
    return {
      root: { position, rotation },
      joints: pose,
      limbs: {},
      velocity: null,
      angularVelocity: { x: 0, y: 0, z: 0 },
    };
  };
}
