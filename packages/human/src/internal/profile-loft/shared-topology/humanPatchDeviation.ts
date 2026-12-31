/** Error of linear interpolation of a bicubic, in the control net's units. */
export function humanPatchDeviation(uu: number, vv: number, uv: number): number {
  return 6 * (uu + vv) / 8 + 9 * uv / 4;
}
