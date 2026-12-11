import type {
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieMeshFacingPair,
  IAutoMovieMeshSelfContact,
  IAutoMovieMeshSelfCrossingOptions,
} from "@automovie/interface";

import { triangleDistance2 } from "../mesh-separation/triangleDistance2";
import { refitRayHierarchyBoxes } from "../mesh-ray-query/refitRayHierarchyBoxes";
import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition/resolveMeshPhysicalVertices";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { coplanarTrianglesOverlap } from "./coplanarTrianglesOverlap";
import { trianglesPierce } from "./trianglesPierce";
import { visitMeshSelfPairs } from "./visitMeshSelfPairs";

/**
 * Bind one mesh topology to a self-contact measurement of its posed positions.
 *
 * The median-split hierarchy is built once over the given positions; each
 * measurement refits its boxes to the posed positions bottom-up, as FCL refits
 * a moved model, and walks the tree against itself. A pair sharing a vertex or
 * a physical vertex (`resolveMeshPhysicalVertices`) is skipped. Every other
 * pair whose boxes meet is tested by the crossing query's strict predicate,
 * and, within `margin`, by whether the two faces point against each other and
 * lie within that distance (`triangleDistance2`).
 */
export function prepareMeshSelfContact(
  mesh: IAutoMovieMesh,
): (
  positions: ArrayLike<number>,
  options?: IAutoMovieMeshSelfCrossingOptions,
) => IAutoMovieMeshSelfContact {
  const indices: number[] = triangleIndicesOf(
    mesh,
    "Mesh self contact (complete triangle buffers)",
  );
  const identity: Int32Array = Int32Array.from(
    resolveMeshPhysicalVertices(mesh).vertices,
  );
  const built: IRayHierarchy = buildRayHierarchy(mesh.positions, indices);
  const tree: Pick<
    IRayHierarchy,
    "box" | "leftChild" | "rightChild" | "first" | "span" | "order"
  > = {
    box: built.box,
    leftChild: built.leftChild,
    rightChild: built.rightChild,
    first: built.first,
    span: built.span,
    order: built.order,
  };
  const length: number = mesh.positions.length;
  return (
    positions: ArrayLike<number>,
    options?: IAutoMovieMeshSelfCrossingOptions,
  ): IAutoMovieMeshSelfContact => {
    if (positions.length !== length)
      throw new Error(
        "Mesh self contact needs the vertex count of its prepared mesh.",
      );
    const tolerance: number = options?.interiorTolerance ?? 0;
    if (tolerance < 0 || tolerance >= 0.5)
      throw new Error("Mesh self contact interior tolerance needs a [0, 0.5) value.");
    const margin: number = options?.margin ?? 0;
    if (margin < 0)
      throw new Error("Mesh self contact needs a nonnegative margin.");
    const box: Float64Array = refitRayHierarchyBoxes(tree, positions, indices);
    const here: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const there: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const flatHere: Float64Array = new Float64Array(9);
    const flatThere: Float64Array = new Float64Array(9);
    const crossings: IAutoMovieMeshCrossing[] = [];
    const facing: IAutoMovieMeshFacingPair[] = [];
    function load(triangle: number, corners: number[][], flat: Float64Array): void {
      for (let k: number = 0; k < 3; ++k) {
        const v: number = 3 * indices[3 * triangle + k]!;
        const corner: number[] = corners[k]!;
        for (let axis: number = 0; axis < 3; ++axis) {
          corner[axis] = positions[v + axis]!;
          flat[3 * k + axis] = positions[v + axis]!;
        }
      }
    }
    function apart(s: number, t: number): boolean {
      for (let axis: number = 0; axis < 3; ++axis) {
        let sLow: number = Infinity;
        let sHigh: number = -Infinity;
        let tLow: number = Infinity;
        let tHigh: number = -Infinity;
        for (let k: number = 0; k < 3; ++k) {
          const a: number = positions[3 * indices[3 * s + k]! + axis]!;
          const b: number = positions[3 * indices[3 * t + k]! + axis]!;
          if (a < sLow) sLow = a;
          if (a > sHigh) sHigh = a;
          if (b < tLow) tLow = b;
          if (b > tHigh) tHigh = b;
        }
        if (sLow - margin > tHigh || tLow - margin > sHigh) return true;
      }
      return false;
    }
    function adjacent(s: number, t: number): boolean {
      for (let i: number = 0; i < 3; ++i) {
        const a: number = identity[indices[3 * s + i]!]!;
        for (let j: number = 0; j < 3; ++j)
          if (a === identity[indices[3 * t + j]!]!) return true;
      }
      return false;
    }
    function facesAgainst(): boolean {
      const ux: number = flatHere[3]! - flatHere[0]!;
      const uy: number = flatHere[4]! - flatHere[1]!;
      const uz: number = flatHere[5]! - flatHere[2]!;
      const vx: number = flatHere[6]! - flatHere[0]!;
      const vy: number = flatHere[7]! - flatHere[1]!;
      const vz: number = flatHere[8]! - flatHere[2]!;
      const px: number = flatThere[3]! - flatThere[0]!;
      const py: number = flatThere[4]! - flatThere[1]!;
      const pz: number = flatThere[5]! - flatThere[2]!;
      const qx: number = flatThere[6]! - flatThere[0]!;
      const qy: number = flatThere[7]! - flatThere[1]!;
      const qz: number = flatThere[8]! - flatThere[2]!;
      return (
        (uy * vz - uz * vy) * (py * qz - pz * qy) +
          (uz * vx - ux * vz) * (pz * qx - px * qz) +
          (ux * vy - uy * vx) * (px * qy - py * qx) <
        0
      );
    }
    visitMeshSelfPairs(tree, box, margin, (s: number, t: number): void => {
      if (adjacent(s, t) || apart(s, t)) return;
      const triangle: number = Math.min(s, t);
      const other: number = Math.max(s, t);
      load(triangle, here, flatHere);
      load(other, there, flatThere);
      if (trianglesPierce(here, there, tolerance)) {
        crossings.push({ triangle, other, coplanar: false });
        return;
      }
      if (coplanarTrianglesOverlap(here, there)) {
        crossings.push({ triangle, other, coplanar: true });
        return;
      }
      if (margin === 0 || !facesAgainst()) return;
      const distance2: number = triangleDistance2(flatHere, flatThere);
      if (distance2 <= margin * margin)
        facing.push({ triangle, other, distance: Math.sqrt(distance2) });
    });
    function byPair(
      a: Pick<IAutoMovieMeshCrossing, "triangle" | "other">,
      b: Pick<IAutoMovieMeshCrossing, "triangle" | "other">,
    ): number {
      return a.triangle - b.triangle || a.other - b.other;
    }
    crossings.sort(byPair);
    facing.sort(byPair);
    return { crossings, facing };
  };
}
