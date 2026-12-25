import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IOutsideSolid } from "./IOutsideSolid";

/**
 * Bound how far a rigid part's realized surface stands outside the union of a link's convex
 * solids, metres.
 *
 * Because distance to a convex set is convex across a triangle, the maximum over a triangle's
 * three vertices upper-bounds the triangle's distance to each solid, and taking the minimum
 * across solids bounds the union.
 *
 * @returns `Infinity` when `solids` is empty.
 */
export function partOutside(
  part: IAutoMovieModelPart,
  toLink: IAutoMovieRigidTransform,
  solids: readonly IOutsideSolid[],
): number {
  if (solids.length === 0) return Infinity;
  const mesh: IAutoMovieMesh = realizeGeometry(part.geometry).mesh;
  const count: number = mesh.positions.length / 3;
  const scale: IAutoMovieVector3 = part.transform?.scale ?? {
    x: 1,
    y: 1,
    z: 1,
  };
  const place = preparePoint(
    part.transform === null
      ? toLink
      : prepareCompose(toLink)(asRigidFrame(part.transform)),
  );
  const outside: readonly Float64Array[] = solids.map(
    (): Float64Array => new Float64Array(count),
  );
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const point: IAutoMovieVector3 = place({
      x: mesh.positions[3 * vertex]! * scale.x,
      y: mesh.positions[3 * vertex + 1]! * scale.y,
      z: mesh.positions[3 * vertex + 2]! * scale.z,
    });
    for (const [index, solid] of solids.entries())
      outside[index]![vertex] = solid.distance(point);
  }
  const corners: number = mesh.indices?.length ?? count;
  let most: number = 0;
  for (let first: number = 0; first < corners; first += 3) {
    const a: number = mesh.indices?.[first] ?? first;
    const b: number = mesh.indices?.[first + 1] ?? first + 1;
    const c: number = mesh.indices?.[first + 2] ?? first + 2;
    let least: number = Infinity;
    for (const far of outside)
      least = Math.min(least, Math.max(far[a]!, far[b]!, far[c]!));
    most = Math.max(most, least);
  }
  return most;
}

function asRigidFrame(
  frame: Pick<IAutoMovieTransform, "translation" | "rotation">,
): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}
