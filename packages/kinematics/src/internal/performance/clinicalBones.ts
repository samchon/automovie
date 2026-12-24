import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieHumanPoseProjection,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/** Invert the canonical display reflection before recovering joint-local rotations. */
export function clinicalBones(
  skeleton: IAutoMovieSkeleton,
  projection: IAutoMovieHumanPoseProjection,
): IAutoMovieResolvedBone[] {
  const placed = new Map(projection.posed.map((bone) => [bone.bone, bone]));
  function placement(name: string) {
    if (name === "leftToes" || name === "rightToes")
      return placed.get(name) ??
        placed.get(name.slice(0, -4) + "HalluxProximal");
    return placed.get(name);
  }
  function reflect(q: IAutoMovieResolvedBone["worldRotation"]) {
    return { x: -q.z, y: -q.y, z: -q.x, w: q.w };
  }
  const result: IAutoMovieResolvedBone[] = [];
  for (const { bone, parent } of skeleton.bones) {
    const source = placement(bone);
    const anchor = parent === null ? null : placement(parent);
    if (!source || anchor === undefined) continue;
    const { x, y, z } = source.position;
    const worldRotation = reflect(source.rotation);
    result.push({
      bone,
      worldPosition: { x: z, y, z: x },
      worldRotation,
      localRotation: anchor
        ? Q.multiply(Q.inverse(reflect(anchor.rotation)), worldRotation)
        : { ...worldRotation },
    });
  }
  return result;
}
