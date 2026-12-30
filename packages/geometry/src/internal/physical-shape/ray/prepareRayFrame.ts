import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { ORIGIN_RIGID_TRANSFORM } from "../../entity-preparation/ORIGIN_RIGID_TRANSFORM";

/**
 * Express a ray in a collider's frame without first placing the collider
 * at a rounded world centre. Axial lines with exact translations stay on
 * the binary64 path. Otherwise keep the line on a single rational grid
 * through both inverse turns. Its parameter is shared by every solid.
 */
export function prepareRayFrame(
  local: IAutoMovieRigidTransform,
  body: IAutoMovieRigidTransform = ORIGIN_RIGID_TRANSFORM,
) {
  const frames = [body, local].filter(({ position: p, rotation: q }) =>
    p.x !== 0 || p.y !== 0 || p.z !== 0 || q.x !== 0 || q.y !== 0 || q.z !== 0,
  ).map(({ position: p, rotation: q }) => {
    const identity: boolean = q.x === 0 && q.y === 0 && q.z === 0;
    const g = finiteBinary64Grid([p.x, p.y, p.z, -q.x, -q.y, -q.z, q.w, 1]);
    return { p, identity, g };
  });
  const simple: boolean = frames.every(({ identity }) => identity);
  return (from: IAutoMovieVector3, along: IAutoMovieVector3) => {
    const origin = { x: from.x, y: from.y, z: from.z };
    if (simple && Math.abs(along.x) + Math.abs(along.y) + Math.abs(along.z) === 1 &&
        (along.x === 0 || Math.abs(along.x) === 1) &&
        (along.y === 0 || Math.abs(along.y) === 1) &&
        (along.z === 0 || Math.abs(along.z) === 1)) {
      let exact: boolean = true;
      let { x, y, z } = origin;
      for (const { p } of frames) {
        exact = exact && representable(x, p.x) && representable(y, p.y) && representable(z, p.z);
        if (!exact) break;
        x -= p.x;
        y -= p.y;
        z -= p.z;
      }
      if (exact) return { from: { x, y, z }, along, grid: undefined };
    }
    const grid: bigint[] = finiteBinary64Grid([
      origin.x, origin.y, origin.z, along.x, along.y, along.z, 1,
    ]);
    for (const { identity, g } of frames) {
      const factor: bigint = g[7]!;
      const unit: bigint = grid[6]!;
      for (let i: number = 0; i < 3; ++i) {
        grid[i] = grid[i]! * factor - g[i]! * unit;
        grid[i + 3] = grid[i + 3]! * factor;
      }
      grid[6] = unit * factor;
      if (identity) continue;
      const x: bigint = g[3]!, y: bigint = g[4]!, z: bigint = g[5]!, w: bigint = g[6]!;
      const norm: bigint = x * x + y * y + z * z + w * w;
      // The conjugate divided by its norm represents a rigid inverse
      // even when the supplied unit quaternion has rounded components.
      for (let i: number = 0; i <= 3; i += 3) {
        const a: bigint = grid[i]!, b: bigint = grid[i + 1]!, c: bigint = grid[i + 2]!;
        const u: bigint = 2n * (y * c - z * b);
        const v: bigint = 2n * (z * a - x * c);
        const t: bigint = 2n * (x * b - y * a);
        grid[i] = norm * a + w * u + y * t - z * v;
        grid[i + 1] = norm * b + w * v + z * u - x * t;
        grid[i + 2] = norm * c + w * t + x * v - y * u;
      }
      grid[6] = grid[6]! * norm;
    }
    return { from: origin, along, grid };
  };
}

/** FastTwoSum applied to a difference. A rounded displacement may overflow. */
function representable(a: number, b: number): boolean {
  const value: number = a - b;
  if (Math.abs(value) === Infinity) return false;
  return Math.abs(a) >= Math.abs(b) ? a - value === b : b + value === a;
}
