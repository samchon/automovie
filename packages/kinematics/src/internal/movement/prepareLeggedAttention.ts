import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionLeggedAttention as Attention,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

// Aim in successive joint frames. Divide the remaining shortest turn
// among the remaining links. The last link removes the full residual.
export function prepareLeggedAttention(
  rig: IAutoMovieEntity.IPrepared,
  windows: readonly Attention[],
  start: number,
  end: number,
  supports: ReadonlySet<string>,
) {
  const bones = new Map(rig.entity.rig.bones.map((bone) => [bone.bone, bone]));
  const jerk = Sampling.prepareMinimumJerk();
  const aim = R.prepareShortestArcFrom({ x: 0, y: 0, z: 1 });
  const sorted = [...windows].sort((a, b) => a.start - b.start);
  let previous: number = start;
  return sorted.map((window) => {
    const { start, end: finish, ease, target, links } = window;
    if (!(previous <= start && start < finish && finish <= end && ease > 0 && 2 * ease <= finish - start) ||
        !links.length || target.type !== "world")
      throw new RangeError("Attention requires disjoint windows and a world target.");
    previous = finish;
    const point = V.copy(target.transform.position);
    if (!Number.isFinite(V.length(point))) throw new RangeError("Unrepresentable attention target.");
    for (const [i, id] of links.entries()) {
      const bone = bones.get(id);
      if (bone?.joint.type !== "spherical" || supports.has(id) || (i && bone.parent !== links[i - 1]))
        throw new RangeError("Attention requires adjacent spherical links outside the support chains.");
    }
    const read = rig.links!([links[0]!]);
    const last = links.at(-1)!;
    const chain = links.map((id) => ({ id, rest: bones.get(id)!.rest }));
    return {
      peak: start + ease,
      apply(t: number, root: IAutoMovieRigidTransform, turns: Record<string, IAutoMovieQuaternion>): void {
        if (t <= start || t >= finish) return;
        const weight: number = jerk.profile(Math.min(1, (t - start) / ease, (finish - t) / ease)).s;
        const first = read({ root, links: turns, travels: {} })[links[0]!]!;
        let { position, rotation } = first;
        for (const [i, { id, rest }] of chain.entries()) {
          const base = turns[id] ?? Q.identity();
          if (i) {
            position = V.add(position, Q.rotateVector(rotation, rest.translation));
            rotation = Q.multiply(Q.multiply(rotation, rest.rotation), base);
          }
          const delta = V.subtract(point, position);
          if (!(V.length(delta) > 0)) throw new RangeError("Attention target coincides with " + id + ".");
          const ray = Q.rotateVector(Q.inverse(rotation), V.normalize(delta));
          const correction = Q.prepareSlerp(Q.identity(), aim(ray))(weight / (chain.length - i));
          turns[id] = Q.multiply(base, correction);
          if (id !== last) rotation = Q.multiply(rotation, correction);
        }
      },
    };
  });
}
