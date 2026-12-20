/** Evaluate value, first, and second partials of one unshifted tensor-product relief net. */
export function evalPreparedReliefNet(
  net: readonly number[],
  columns: number,
  iu: number,
  wu: readonly number[],
  du: readonly number[],
  eu: readonly number[],
  iv: number,
  wv: readonly number[],
  dv: readonly number[],
  ev: readonly number[],
  su: number,
  sv: number,
): [number, number, number, number, number, number] {
  let f0: number = 0;
  let f1: number = 0;
  let f2: number = 0;
  let f3: number = 0;
  let f4: number = 0;
  let f5: number = 0;
  for (let a: number = 0; a < 4; ++a) {
    const rowOffset: number = (iu + a) * columns + iv;
    const wua: number = wu[a]!;
    const dua: number = du[a]!;
    const eua: number = eu[a]!;
    for (let b: number = 0; b < 4; ++b) {
      const h: number = net[rowOffset + b]!;
      const wvb: number = wv[b]!;
      const dvb: number = dv[b]!;
      const evb: number = ev[b]!;
      f0 += wua * wvb * h;
      f1 += dua * wvb * h * su;
      f2 += wua * dvb * h * sv;
      f3 += eua * wvb * h * su * su;
      f4 += dua * dvb * h * su * sv;
      f5 += wua * evb * h * sv * sv;
    }
  }
  return [f0, f1, f2, f3, f4, f5];
}
