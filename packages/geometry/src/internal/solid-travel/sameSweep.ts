import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITraveller } from "./ITraveller";

/** Prove a tie between two copies of one moving surface, ignoring their names. */
export function sameSweep(
  one: ITraveller,
  first: IAutoMovieRigSolid,
  two: ITraveller,
  second: IAutoMovieRigSolid,
): boolean {
  if (one !== two && (one.stops.length !== two.stops.length ||
      !one.stops.every((stop, i) => stop.time === two.stops[i]!.time && samePlace(stop, two.stops[i]!))))
    return false;
  if (first === second) return true;
  if (first.kind === "terrain" || second.kind === "terrain" ||
      !samePlace(first.transform, second.transform)) return false;
  if (first.kind === "box")
    return second.kind === "box" && sameVector(first.halfExtents, second.halfExtents);
  if (first.kind === "sphere")
    return second.kind === "sphere" && first.radius === second.radius;
  if (first.kind === "capsule" || first.kind === "cylinder")
    return first.kind === second.kind && first.radius === second.radius &&
      first.halfLength === second.halfLength;
  return first.kind === "mesh" && second.kind === "mesh" && first.closed === second.closed &&
    first.positions === second.positions && first.indices === second.indices;
}

function samePlace(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return sameVector(a.position, b.position) && sameVector(a.rotation, b.rotation) &&
    a.rotation.w === b.rotation.w;
}

function sameVector(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}
