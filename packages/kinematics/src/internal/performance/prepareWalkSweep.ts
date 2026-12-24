import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieWorldBounds as Bounds,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ITravelTrack } from "../human-travel/ITravelTrack";
import type { IRig } from "./retainedRigs";

/** The straight knee has no bounded angular rate. Enclose its solids by
 * distance to the translating hip or ankle instead of differentiating IK. */
export function prepareWalkSweep(
  { clock, drop, rise, pelvis }: NonNullable<ITravelTrack["sweep"]>, entry: Reader.ISubject, rig: IRig,
) {
  const { bones } = entry;
  if (!bones) return;
  const world = Rigid.preparePoint(entry.root);
  const axes = ["x", "y", "z"] as const;
  function hull(points: readonly Vector[]): { low: Vector; high: Vector } {
    const low = { x: 0, y: 0, z: 0 }, high = { ...low };
    for (const point of points) {
      const delta = V.subtract(point, entry.root.position);
      for (const axis of axes) {
        low[axis] = Math.min(low[axis], delta[axis]);
        high[axis] = Math.max(high[axis], delta[axis]);
      }
    }
    return { low, high };
  }
  // The ankles follow convex combinations of two stations. A linear pendulum
  // that starts and ends at rest stays in the hull of the pressures under it,
  // and the pelvis in that hull less the share of the legs.
  const stations = hull(clock.footfalls.map(({ point }) => point)), root = hull(pelvis);
  const swing = Math.abs(clock.armSwing ?? 0) * 15;
  return function sweep(bone: Bone, shape: Shape): Bounds | undefined {
    const box = structuredClone(shape.bounds);
    let pivot: Bone | undefined;
    let arm = false;
    for (
      let link: Bone | null | undefined = bone;
      link;
      link = rig.parents.get(link)
    ) {
      if (link === "leftLowerLeg" || link === "rightLowerLeg") {
        pivot = link === "leftLowerLeg" ? "leftFoot" : "rightFoot";
        break;
      }
      if (
        link === "leftUpperLeg" ||
        link === "rightUpperLeg" ||
        link === "leftUpperArm" ||
        link === "rightUpperArm"
      ) {
        pivot = link;
        arm = link.endsWith("Arm");
        break;
      }
    }
    let margin = 0;
    const { low, high } = pivot?.endsWith("Foot") ? stations : root;
    if (pivot) {
      const joint = bones![Index[pivot]];
      if (!joint) return;
      const center = world(joint.worldPosition);
      const radius = Math.hypot(...axes.map((axis) =>
        Math.max(Math.abs(box.min[axis] - center[axis]), Math.abs(box.max[axis] - center[axis]))));
      if (arm) {
        const angle = entry.motion?.pose.joints.find((j) => j.bone === pivot)?.flexion ??
          0;
        margin = radius * (Math.abs(angle) + swing) * Q.DEG2RAD;
      } else {
        // Both endpoint positions admit the one-millimetre exact fit
        // error of prepareLimbFit. The ankle is common to shin and foot.
        margin = radius + (pivot.endsWith("Foot") ? 2 * 0.001 + rise : 0);
        for (const axis of axes) {
          box.min[axis] = center[axis];
          box.max[axis] = center[axis];
        }
      }
    }
    for (const axis of axes) {
      box.min[axis] += low[axis] - margin;
      box.max[axis] += high[axis] + margin;
    }
    box.min.y -= drop;
    box.max.y += clock.lift;
    return box;
  };
}
