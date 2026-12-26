import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchOperators } from "./IPatchOperators";
import { patchTriangleNormal } from "./patchTriangleNormal";

/**
 * Assemble the linear elements' stiffness, which is the cotangent Laplacian
 * (Pinkall and Polthier, Computing discrete minimal surfaces and their
 * conjugates, 1993), and each vertex's share of the area: its Voronoi region
 * within acute triangles, half of an obtuse triangle at its obtuse corner and a
 * quarter at the others (Meyer, Desbrun, Schroeder and Barr, Discrete
 * differential-geometry operators for triangulated 2-manifolds, 2003, section
 * 3.3).
 */
export function assemblePatchOperators(mesh: IPatchMesh): IPatchOperators {
  const { positions, triangles } = mesh;
  const count: number = positions.length / 3;
  const stiffness: Map<number, number>[] = Array.from(
    { length: count },
    () => new Map<number, number>(),
  );
  const areas: Float64Array = new Float64Array(count);
  const add = (row: number, column: number, value: number): void => {
    const entries: Map<number, number> = stiffness[row]!;
    entries.set(column, (entries.get(column) ?? 0) + value);
  };
  for (let t: number = 0; t < triangles.length; t += 3) {
    const corners: number[] = triangles.slice(t, t + 3);
    const normal = patchTriangleNormal(
      positions,
      corners[0]!,
      corners[1]!,
      corners[2]!,
    );
    const twice: number = hypotBinary64(normal[0], normal[1], normal[2]);
    if (twice === 0) continue;
    // Cotangent of each corner and squared length of the side opposite it.
    const dots: number[] = [];
    const squares: number[] = [];
    for (let k: number = 0; k < 3; ++k) {
      const [o, a, b]: number[] = [
        corners[k]!,
        corners[(k + 1) % 3]!,
        corners[(k + 2) % 3]!,
      ];
      let dot: number = 0;
      let square: number = 0;
      for (let d: number = 0; d < 3; ++d) {
        const x: number = positions[3 * a! + d]!;
        const y: number = positions[3 * b! + d]!;
        const z: number = positions[3 * o! + d]!;
        dot += (x - z) * (y - z);
        square += (x - y) * (x - y);
      }
      dots.push(dot);
      squares.push(square);
      const half: number = dot / twice / 2;
      add(a!, b!, -half);
      add(b!, a!, -half);
      add(a!, a!, half);
      add(b!, b!, half);
    }
    const obtuse: number = dots.findIndex((dot) => dot < 0);
    for (let k: number = 0; k < 3; ++k) {
      const [i, j]: [number, number] = [(k + 1) % 3, (k + 2) % 3];
      areas[corners[k]!]! +=
        obtuse === -1
          ? (squares[i]! * dots[i]! + squares[j]! * dots[j]!) / twice / 8
          : twice / (obtuse === k ? 4 : 8);
    }
  }
  return { stiffness, areas };
}
