/** Evaluate value and first partials of one unshifted tensor-product relief net. */
export function evalPreparedReliefNet1(
  net: readonly number[],
  columns: number,
  iu: number,
  wu: readonly number[],
  du: readonly number[],
  iv: number,
  wv: readonly number[],
  dv: readonly number[],
  su: number,
  sv: number,
): [number, number, number] {
  let f0: number = 0;
  let f1: number = 0;
  let f2: number = 0;
  for (let a: number = 0; a < 4; ++a) {
    const rowOffset: number = (iu + a) * columns + iv;
    const wua: number = wu[a]!;
    const dua: number = du[a]!;
    for (let b: number = 0; b < 4; ++b) {
      const h: number = net[rowOffset + b]!;
      const wvb: number = wv[b]!;
      const dvb: number = dv[b]!;
      f0 += wua * wvb * h;
      f1 += dua * wvb * h * su;
      f2 += wua * dvb * h * sv;
    }
  }
  return [f0, f1, f2];
}
