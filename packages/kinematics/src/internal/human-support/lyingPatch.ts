import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ISupportInput } from "./ISupportInput";

/** The floor footprint of a resting body, excluding every moving chain. */
export function lyingPatch(
  { rig, root, bones }: ISupportInput, moving: ReadonlySet<Bone>, floor: number,
): Reader.IContact["material"] {
  const world = Rigid.prepareCompose(root);
  const points: Vector[] = [];
  let lowest: { bone: Bone; point: Vector; clearance: number } | undefined;
  for (
    const segment of
    (rig.geometry ??
    rig.segments ??
    rig.profile)?.segments ??
    []
  ) {
    const bone = segment.bone as Bone;
    const link = bones[Index[bone]];
    if (!link) continue;
    let current: Bone | null = bone;
    while (current && !moving.has(current))
      current = rig.parents.get(current) ?? null;
    if (current) continue;
    const place = Rigid.preparePoint(world(Rigid.bone(link)));
    for (const shape of segment.shapes) {
      const core = Physics.modelSolidCore(shape);
      for (const p of core.points) {
        const { x, y, z } = place(p);
        const clearance = y - core.radius - floor;
        if (!(Math.abs(clearance) <= Film.FILM_SITE)) continue;
        const point = { x, y: 0, z };
        points.push(point);
        if (!lowest || clearance < lowest.clearance)
          lowest = { bone, point, clearance };
      }
    }
  }
  return lowest &&
    { ...lowest, normal: { x: 0, y: 1, z: 0 }, patch: Geometry.prepareConvexHull2D()(points) };
}
