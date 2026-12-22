/**
 * Evaluate the canonical second-order relief partials `(h_ss, h_st, h_tt)` on
 * an unshifted net when `(h, h_s, h_t)` all vanish, preserving exact
 * second-order skip, refusal, and signed-zero parity with `prepareReliefJetStation`.
 */
export function hasNonZeroReliefSecondPartials(
  net: readonly number[],
  columns: number,
  iu: number,
  wu: readonly number[],
  du: readonly number[],
  eu: readonly number[],
  iv: number,
  vCoord: number,
  wv: readonly number[],
  dv: readonly number[],
  su: number,
  sv: number,
): boolean {
  const fv: number = vCoord - iv;
  const ev: readonly [number, number, number, number] = [
    1 - fv,
    3 * fv - 2,
    1 - 3 * fv,
    fv,
  ];
  let h3: number = 0;
  let h4: number = 0;
  let h5: number = 0;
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
      h3 += eua * wvb * h * su * su;
      h4 += dua * dvb * h * su * sv;
      h5 += wua * evb * h * sv * sv;
    }
  }
  return h3 !== 0 || h4 !== 0 || h5 !== 0;
}
