import { ORDINARY_QUATERNION_SQUARED_MAX } from "./ORDINARY_QUATERNION_SQUARED_MAX";
import { ORDINARY_QUATERNION_SQUARED_MIN } from "./ORDINARY_QUATERNION_SQUARED_MIN";
import { quaternionNormalizationDivisor } from "./quaternionNormalizationDivisor";

/**
 * Normalization of four already completed scalar components.
 *
 * Read the same normalized X/Y/Z/W from completed scalar inputs. Zero length
 * visits identity; nonfinite propagation stays arithmetic. Every callback
 * runs once synchronously and owns its result. No source record is created.
 */
export function readNormalizedQuaternionScalars<Result, Context>(
  x: number,
  y: number,
  z: number,
  w: number,
  read: (x: number, y: number, z: number, w: number, context: Context) => Result,
  context: Context,
): Result {
  let a: number = x;
  let b: number = y;
  let c: number = z;
  let d: number = w;
  let squared: number = x * x + y * y + z * z + w * w;
  if (
    squared < ORDINARY_QUATERNION_SQUARED_MIN ||
    squared > ORDINARY_QUATERNION_SQUARED_MAX
  ) {
    const divisor: number = quaternionNormalizationDivisor(x, y, z, w);
    if (divisor !== 1) {
      a = x / divisor;
      b = y / divisor;
      c = z / divisor;
      d = w / divisor;
      squared = a * a + b * b + c * c + d * d;
    }
  }
  const len: number = Math.sqrt(squared);
  if (len === 0) return read(0, 0, 0, 1, context);
  const inv: number = 1 / len;
  return read(a * inv, b * inv, c * inv, d * inv, context);
}
