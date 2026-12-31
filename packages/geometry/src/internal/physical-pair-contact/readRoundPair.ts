import type {
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISphereSeparationGrid } from "../shape-separation/ISphereSeparationGrid";
import { boundSphereSeparation } from "../shape-separation/boundSphereSeparation";
import { roundSeparationGrid } from "../shape-separation/roundSeparationGrid";
import { sphereSeparationGrid } from "../shape-separation/sphereSeparationGrid";
import { projectTriangleGrid } from "../triangle-geometry/projectTriangleGrid";
import type { IRoundContact } from "./IRoundContact";

const ZERO = new Float64Array(3);

/** Project the round cores before the world translation can round their endpoints together. */
export function readRoundPair(
  shapeA: IRoundContact,
  shapeB: IRoundContact,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  bounds?: { near: number; far: number; distance: number },
): IAutoMoviePhysicalShapePairContact {
  const gap = bounds ?? { near: 0, far: 0, distance: 0 };
  const witness = new Float64Array(10);
  const midpoint = { x: 0, y: 0, z: 0 };
  const a = pack(poseA), b = pack(poseB);
  const spheres = shapeA.kind === "sphere" && shapeB.kind === "sphere";
  if (spheres)
    boundSphereSeparation(
      a, 0, b, 0, shapeA.offset, 0, shapeB.offset, 0,
      shapeA.radius, shapeB.radius, gap, undefined, witness,
      undefined, undefined, Infinity, undefined, undefined, midpoint,
    );
  // Coincident spheres use the first local X axis, including when a
  // sub-tick offset moves a surface point across a rounding midpoint.
  if (!spheres || witness[3] === 0) {
    const placed = sphereSeparationGrid(
      a, 0, b, 0, ZERO, 0, ZERO, 0, shapeA.radius, shapeB.radius, false,
      shapeA.offset, shapeB.offset, shapeA.axis, undefined, undefined,
      shapeA.turns, shapeB.turns, shapeB.axis,
    );
    roundSeparationGrid(projectAxes(placed), gap, Infinity, witness, midpoint);
  }
  return {
    distance: gap.distance,
    midpoint,
    normal: { x: witness[0]!, y: witness[1]!, z: witness[2]! },
    pointA: { x: witness[4]!, y: witness[5]!, z: witness[6]! },
    pointB: { x: witness[7]!, y: witness[8]!, z: witness[9]! },
  };
}

/** The differences of two segments fill a parallelogram, possibly a segment or a point. */
function projectAxes(placed: ISphereSeparationGrid): ISphereSeparationGrid {
  const { grid, scale, radius } = placed;
  const start = grid.length - 12;
  const u: bigint[] = [], v: bigint[] = [], query: bigint[] = [];
  for (let k = 0; k < 3; ++k) {
    const a = grid[start + k]! - grid[3 + k]!;
    const b = grid[start + 6 + k]! - grid[6 + k]!;
    u.push(-2n * a);
    v.push(2n * b);
    query.push(grid[3 + k]! - a - grid[6 + k]! + b);
  }
  let { s, t, divisor, residual } = projectTriangleGrid([...query, ...u, ...v, 1n]);
  const first = u.some((x) => x !== 0n);
  const second = v.some((x) => x !== 0n);
  if (first && second && residual !== 0n) {
    const opposite = query.map((x, k) => u[k]! + v[k]! - x);
    const other = projectTriangleGrid([...opposite, ...u, ...v, 1n]);
    if (other.residual * divisor < residual * other.divisor) {
      divisor = other.divisor;
      residual = other.residual;
      s = divisor - other.s;
      t = divisor - other.t;
    }
  }
  const result = { grid, scale, squared: residual * divisor, denominator: divisor, radius: radius * divisor };
  let direction: bigint[] | undefined;
  if (residual === 0n) {
    // Cross the axes in declaration order. A parallel pair takes the
    // capsule's local X, or the first sphere's X for two points.
    direction = [
      u[2]! * v[1]! - u[1]! * v[2]!,
      u[0]! * v[2]! - u[2]! * v[0]!,
      u[1]! * v[0]! - u[0]! * v[1]!,
    ];
    if (direction.every((x) => x === 0n)) {
      const useB = !first && second;
      direction = query.map((_, k) =>
        grid[start + (useB ? 9 : 3) + k]! - grid[(useB ? 6 : 3) + k]!);
    }
  }
  for (let k = 0; k < 3; ++k) {
    grid[3 + k] = (grid[3 + k]! + u[k]! / 2n) * divisor - s * u[k]!;
    grid[6 + k] = (grid[6 + k]! - v[k]! / 2n) * divisor + t * v[k]!;
  }
  grid[1] = grid[1]! * divisor;
  grid[2] = grid[2]! * divisor;
  return direction ? { ...result, direction } : result;
}

function pack({ position: p, rotation: q }: IAutoMovieRigidTransform): Float64Array {
  return Float64Array.of(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
}
