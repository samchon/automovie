import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/**
 * Sample a point on an `IHumanSkinSketch` at continuous row `rowF` and periodic column `colF`,
 * writing directly into `out[offset..offset+2]` with zero tuple allocations.
 */
export function sampleSketchInto(
  sketch: IHumanSkinSketch,
  rowF: number,
  colF: number,
  mirrorX: boolean,
  out: Float64Array,
  offset: number,
): void {
  const rows = sketch.rows;
  const rCount: number = rows.length;
  const cCount: number = rows[0]!.length;

  let r0: number;
  let r1: number;
  let tr: number;
  if (sketch.start === undefined) {
    const wrapped: number = ((rowF % rCount) + rCount) % rCount;
    r0 = Math.floor(wrapped);
    r1 = r0 + 1 === rCount ? 0 : r0 + 1;
    tr = wrapped - r0;
  } else {
    const clamped: number = rowF <= 0 ? 0 : rowF >= rCount - 1 ? rCount - 1 : rowF;
    r0 = Math.floor(clamped);
    r1 = r0 + 1 >= rCount ? rCount - 1 : r0 + 1;
    tr = clamped - r0;
  }

  let wrappedC: number = colF >= 0 && colF < cCount ? colF : colF % cCount;
  if (wrappedC < 0) wrappedC += cCount;
  const c0: number = Math.floor(wrappedC);
  const c1: number = c0 + 1 === cCount ? 0 : c0 + 1;
  const tc: number = wrappedC - c0;

  const row0 = rows[r0]!;
  const row1 = rows[r1]!;
  const p00 = row0[c0]!;
  const p01 = row0[c1]!;
  const p10 = row1[c0]!;
  const p11 = row1[c1]!;

  const omr: number = 1 - tr;
  const omc: number = 1 - tc;
  const w00: number = omr * omc;
  const w01: number = omr * tc;
  const w10: number = tr * omc;
  const w11: number = tr * tc;

  const x: number = w00 * p00[0] + w01 * p01[0] + w10 * p10[0] + w11 * p11[0];
  out[offset] = mirrorX ? -x : x;
  out[offset + 1] = w00 * p00[1] + w01 * p01[1] + w10 * p10[1] + w11 * p11[1];
  out[offset + 2] = w00 * p00[2] + w01 * p01[2] + w10 * p10[2] + w11 * p11[2];
}
