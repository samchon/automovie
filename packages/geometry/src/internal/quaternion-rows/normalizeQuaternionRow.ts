import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IQuaternionRowTarget } from "./IQuaternionRowTarget";

/** Scale a quaternion to unit length in place; a zero quaternion becomes the identity. */
export function normalizeQuaternionRow(
  q: IQuaternionRowTarget,
  i: number,
): void {
  const size: number = hypotBinary64(q[i]!, q[i + 1]!, q[i + 2]!, q[i + 3]!);
  if (size === 0) {
    q[i] = 0;
    q[i + 1] = 0;
    q[i + 2] = 0;
    q[i + 3] = 1;
    return;
  }
  for (let k: number = 0; k < 4; ++k) q[i + k] = q[i + k]! / size;
}
