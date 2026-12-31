import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";

const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;

/** The angle in degrees between two directions, rounded outward. Infinite where one of them has no direction. */
export function measureDirectionTurn(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): number {
  const a: number = hypotBinary64(ax, ay, az);
  const b: number = hypotBinary64(bx, by, bz);
  if (a === 0 || b === 0) return Infinity;
  const px: number = ax / a, py: number = ay / a, pz: number = az / a;
  const qx: number = bx / b, qy: number = by / b, qz: number = bz / b;
  if (px === qx && py === qy && pz === qz) return 0;
  const cross: number = hypotBinary64(
    py * qz - pz * qy,
    pz * qx - px * qz,
    px * qy - py * qx,
  );
  return Math.min(180, atan2Binary64(cross, px * qx + py * qy + pz * qz) * RAD2DEG * OUTWARD_SCALE);
}
