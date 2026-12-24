import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionLeggedAttention as Attention,
  IAutoMovieEntity,
  IAutoMovieJointSpherical,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareLeggedTarget } from "./prepareLeggedTarget";

// Aim in successive joint frames. Divide the remaining shortest turn
// among the remaining links. The last link removes the full residual.
export function prepareLeggedAttention(
  rig: IAutoMovieEntity.IPrepared,
  windows: readonly Attention[],
  start: number,
  end: number,
  supports: ReadonlySet<string>,
  performance?: Parameters<typeof prepareLeggedTarget>[1],
) {
  const bones = new Map(rig.entity.rig.bones.map((bone) => [bone.bone, bone]));
  const jerk = Sampling.prepareMinimumJerk();
  const aim = R.prepareShortestArcFrom({ x: 0, y: 0, z: 1 });
  const sorted = [...windows].sort((a, b) => a.start - b.start);
  let previous: number = start;
  return sorted.map((window) => {
    const { start, end: finish, ease, target, links } = window;
    if (!(previous <= start && start < finish && finish <= end && ease > 0 && 2 * ease <= finish - start) ||
        !links.length)
      throw new RangeError("Attention requires disjoint windows and named links.");
    previous = finish;
    const frame = prepareLeggedTarget(target, performance);
    for (const [i, id] of links.entries()) {
      const bone = bones.get(id);
      if (
        bone?.joint.type !== "spherical" || supports.has(id) || (i && bone.parent !== links[i - 1])
      )
        throw new RangeError("Attention requires adjacent spherical links outside the support chains.");
    }
    const read = rig.links!([links[0]!]);
    const last = links.at(-1)!;
    const chain = links.map((id) => {
      const { rest, joint } = bones.get(id)!;
      return { id, rest, project: joint.type === "spherical" ? prepareAimRange(joint) : undefined };
    });
    return {
      peak: start + ease,
      apply(
        t: number,
        root: IAutoMovieRigidTransform,
        turns: Record<string, IAutoMovieQuaternion>,
      ): void {
        if (t <= start || t >= finish) return;
        const point = frame(t).position;
        if (!Number.isFinite(V.length(point)))
          throw new RangeError("Unrepresentable attention target.");
        const weight: number = jerk.profile(Math.min(1, (t - start) / ease, (finish - t) / ease)).s;
        const first = read({ root, links: turns, travels: {} })[links[0]!]!;
        let { position, rotation } = first;
        for (const [i, { id, rest, project }] of chain.entries()) {
          const base = turns[id] ?? Q.identity();
          if (i) {
            position = V.add(position, Q.rotateVector(rotation, rest.translation));
            rotation = Q.multiply(Q.multiply(rotation, rest.rotation), base);
          }
          const delta = V.subtract(point, position);
          if (!(V.length(delta) > 0))
            throw new RangeError("Attention target coincides with " + id + ".");
          const ray = Q.rotateVector(Q.inverse(rotation), V.normalize(delta));
          const correction = Q.prepareSlerp(Q.identity(), aim(ray))(weight / (chain.length - i));
          const proposal = Q.multiply(base, correction);
          const admitted = project ? project(proposal) : proposal;
          turns[id] = admitted;
          if (id !== last)
            rotation = Q.multiply(Q.multiply(rotation, Q.inverse(base)), admitted);
        }
      },
    };
  });
}

// Attention is a direction goal. Stop at the available angular excursion
// before computing a child's residual in its new parent frame.
function prepareAimRange(joint: IAutoMovieJointSpherical) {
  if (joint.limit.type !== "clinical") return undefined;
  const { axes } = joint;
  const { constraint } = joint.limit;
  const decode = K.prepareDecomposeJointRotation(axes);
  const compose = K.prepareAdmitPreparedJointInto({
    axes,
    basis: axes,
    frame: undefined,
  });
  const values = new Float64Array(4);
  function limit(
    axis: "flexion" | "abduction" | "twist",
    angle: number,
  ): number {
    const bounds = constraint[axis];
    return !bounds || joint.locked?.includes(axis)
      ? 0
      : Math.max(bounds.min, Math.min(bounds.max, angle));
  }
  return (turn: IAutoMovieQuaternion): IAutoMovieQuaternion => {
    const a = decode(turn);
    compose(
      values,
      0,
      limit("flexion", a.flexion),
      limit("abduction", a.abduction),
      limit("twist", a.twist),
    );
    return { x: values[0]!, y: values[1]!, z: values[2]!, w: values[3]! };
  };
}
