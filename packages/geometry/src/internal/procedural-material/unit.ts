import { hypotBinary64 } from "../binary64/binary64Operations";

/*
 * The vector scaled to unit length.
 */
export function unit(v: [number, number, number]): [number, number, number] {
  const length: number = hypotBinary64(v[0], v[1], v[2]);
  return [v[0] / length, v[1] / length, v[2] / length];
}
