/**
 * Write the shortest shift that stays behind each of some planes.
 *
 * It lies at the origin, or on one plane, on the line of two or in the corner of three.
 *
 * @param planes Four numbers for each plane: its unit normal, and how far the shift may go along it.
 * @param slack Metres by which rounding may pass a plane.
 * @returns Whether there is one.
 */
export function leastShift(
  planes: Float64Array,
  count: number,
  slack: number,
  out: Float64Array,
): boolean {
  let least: number = Infinity;
  consider(0, 0, 0);
  for (let i: number = 0; i < 4 * count; i += 4) {
    const ix: number = planes[i]!, iy: number = planes[i +
      1]!, iz: number = planes[i +
      2]!, far: number = planes[i +
      3]!;
    consider(far * ix, far * iy, far * iz);
    for (let j: number = i + 4; j < 4 * count; j += 4) {
      const jx: number = planes[j]!, jy: number = planes[j +
        1]!, jz: number = planes[j +
        2]!, other: number = planes[j +
        3]!;
      const lean: number = ix * jx + iy * jy + iz * jz;
      const square: number = 1 - lean * lean;
      if (square <= Number.EPSILON) continue;
      const one: number = (far -
        lean * other) /
        square, two: number = (other -
        lean * far) /
        square;
      consider(one * ix + two * jx, one * iy + two * jy, one * iz + two * jz);
      const cx: number = iy * jz -
        iz * jy, cy: number = iz * jx -
        ix * jz, cz: number = ix * jy -
        iy * jx;
      for (let k: number = j + 4; k < 4 * count; k += 4) {
        const kx: number = planes[k]!, ky: number = planes[k +
          1]!, kz: number = planes[k +
          2]!, last: number = planes[k +
          3]!;
        const volume: number = cx * kx + cy * ky + cz * kz;
        if (Math.abs(volume) <= Number.EPSILON) continue;
        consider(
          (far * (jy * kz - jz * ky) + other * (ky * iz - kz * iy) + last * cx) / volume,
          (far * (jz * kx - jx * kz) + other * (kz * ix - kx * iz) + last * cy) / volume,
          (far * (jx * ky - jy * kx) + other * (kx * iy - ky * ix) + last * cz) / volume,
        );
      }
    }
  }
  return least < Infinity;

  function consider(x: number, y: number, z: number): void {
    const square: number = x * x + y * y + z * z;
    if (square >= least) return;
    for (let at: number = 0; at < 4 * count; at += 4)
      if (
        planes[at]! * x + planes[at +
        1]! * y + planes[at +
        2]! * z >
        planes[at +
        3]! + slack
      )
        return;
    least = square;
    out[0] = x;
    out[1] = y;
    out[2] = z;
  }
}
