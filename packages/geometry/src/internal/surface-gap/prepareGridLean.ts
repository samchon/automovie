import type { IAutoMovieHeightRule, IAutoMovieVector3 } from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { prepareHeightfieldSample } from "../surface-ground/prepareHeightfieldSample";
import { prepareLatticeCell } from "../surface-ground/prepareLatticeCell";
import { angleBetween } from "../vectors/vector3/angleBetween";

/**
 * Prepare how far the normal of a height grid differs from that of a triangle drawn over it.
 *
 * Each drawn triangle lies in one cell. There the climb along each axis is linear in the other
 * coordinate, so the climbs over the triangle fill the triangle of those at its corners. A cap narrower
 * than a half sphere holds all their normals when it holds the three, so the greatest angle is at one of them.
 *
 * Beyond the grid the height of its edge goes on, which does not climb outward.
 *
 * A wall stands in the same upright plane as that of the ground. Only the weld of its ends turns it.
 *
 * @param size Greatest coordinate of the ground over the plan, metres.
 * @returns Reads the corners of a triangle and its unit normal, and gives radians.
 */
export function prepareGridLean(
  rule: IAutoMovieHeightRule.IHeightfield,
  size: number,
): (corners: readonly number[], facing: IAutoMovieVector3) => number {
  const { originX, spacingX, columns, originZ, spacingZ, rows } = rule;
  const [columnAt, rowAt] = [
    prepareLatticeCell(originX, spacingX, columns),
    prepareLatticeCell(originZ, spacingZ, rows),
  ];
  const stored: (column: number, row: number) => number = prepareHeightfieldSample(rule);
  return (corners, facing) => {
    const xs: readonly number[] = [corners[0]!, corners[3]!, corners[6]!];
    const zs: readonly number[] = [corners[2]!, corners[5]!, corners[8]!];
    if ((xs[1]! - xs[0]!) * (zs[2]! - zs[0]!) === (zs[1]! - zs[0]!) * (xs[2]! - xs[0]!)) {
      const long: number = Math.max(...[0, 1, 2].map(
        (k) => hypotBinary64(xs[(k + 1) % 3]! - xs[k]!, zs[(k + 1) % 3]! - zs[k]!),
      ));
      return asinBinary64(Math.min(1, 2 * weldDistance(size) / long)) + 16 * Number.EPSILON;
    }
    const [x, z]: readonly number[] = [xs, zs].map(([a, b, c]) => a! / 3 + b! / 3 + c! / 3);
    const [{ index: column }, { index: row }] = [columnAt(x!), rowAt(z!)];
    const [a, b, c, d]: readonly number[] = [
      stored(column, row), stored(column + 1, row), stored(column, row + 1), stored(column + 1, row + 1),
    ];
    const isBeyondX: boolean = x! < originX || x! > originX + (columns - 1) * spacingX;
    const isBeyondZ: boolean = z! < originZ || z! > originZ + (rows - 1) * spacingZ;
    const side: number = facing.y < 0 ? -1 : 1;
    const angles: readonly number[] = xs.map((at, k) => {
      const shareX: number = shareOf((at - (originX + column * spacingX)) / spacingX);
      const shareZ: number = shareOf((zs[k]! - (originZ + row * spacingZ)) / spacingZ);
      const climbX: number = isBeyondX ? 0 : ((1 - shareZ) * (b! - a!) + shareZ * (d! - c!)) / spacingX;
      const climbZ: number = isBeyondZ ? 0 : ((1 - shareX) * (c! - a!) + shareX * (d! - b!)) / spacingZ;
      return angleBetween(facing, { x: -side * climbX, y: side, z: -side * climbZ });
    });
    const high: number = Math.max(...[a, b, c, d].map((height) => Math.abs(height!)));
    return Math.max(...angles) + 32 * Number.EPSILON * (1 + high / Math.min(spacingX, spacingZ));
  };
}

function shareOf(value: number): number {
  return Math.max(0, Math.min(1, value));
}
