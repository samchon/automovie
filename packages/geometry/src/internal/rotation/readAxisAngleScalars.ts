import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { DEG2RAD } from "./quaternion/DEG2RAD";
import { quaternionNormalizationDivisor } from "./quaternionNormalizationDivisor";

// The callback receives both scalars by value before it can re-enter.
const pair: Float64Array = new Float64Array(2);

/** Read a right-handed axis-angle turn without packing the axis or rotation. */
export function readAxisAngleScalars<Result>(
  x: number, y: number, z: number, degrees: number,
  read: (x: number, y: number, z: number, w: number) => Result,
): Result {
  const divisor: number = quaternionNormalizationDivisor(x, y, z);
  const dx: number = x / divisor;
  const dy: number = y / divisor;
  const dz: number = z / divisor;
  const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (length === 0) return read(0, 0, 0, 1);
  const half: number = (degrees * DEG2RAD) / 2;
  writeSineCosine(half, pair, 0);
  const factor: number = pair[0]! / length;
  return read(dx * factor, dy * factor, dz * factor, pair[1]!);
}
