import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import { solidMeshLoopArc } from "./solidMeshLoopArc";

export function solidMeshLoopAligned(
  mesh: IAutoMovieSolidMesh.IMesh,
  loop: readonly number[],
  cycle: readonly number[],
): number[] {
  /** Read a mesh vertex's position. */
  function p(v: number): AutoMovieVector3Tuple {
    return [
      mesh.positions[3 * v]!,
      mesh.positions[3 * v + 1]!,
      mesh.positions[3 * v + 2]!,
    ];
  }
  const head: AutoMovieVector3Tuple = p(loop[0]!);
  let start: number = 0;
  cycle.forEach((v: number, k: number): void => {
    if (
      AutoMovieCoreSolidVector.norm(AutoMovieCoreSolidVector.sub(p(v), head)) < AutoMovieCoreSolidVector.norm(AutoMovieCoreSolidVector.sub(p(cycle[start]!), head))
    )
      start = k;
  });
  const forward: number[] = cycle.map(
    (_: number, k: number): number => cycle[(start + k) % cycle.length]!,
  );
  const backward: number[] = [forward[0]!, ...forward.slice(1).reverse()];
  /** Read the point a quarter turn along a vertex order. */
  function quarter(ids: readonly number[]): AutoMovieVector3Tuple {
    const a: number[] = solidMeshLoopArc(mesh, ids);
    const k: number = a.findIndex((x: number): boolean => x >= Math.PI / 2);
    return p(ids[k < 0 ? 0 : k]!);
  }
  const target: AutoMovieVector3Tuple = quarter(loop);
  return AutoMovieCoreSolidVector.norm(AutoMovieCoreSolidVector.sub(quarter(forward), target)) <=
    AutoMovieCoreSolidVector.norm(AutoMovieCoreSolidVector.sub(quarter(backward), target))
    ? forward
    : backward;
}
