import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

export function readExteriorShapeDistance(
  x: number,
  y: number,
  z: number,
): number {
  return hypotBinary64(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0));
}
