/**
 * The nine real spherical harmonics of bands 0 to 2 along a unit direction.
 *
 * The normalizations are the published six decimals, which the shader repeats, so
 * each term is within 1e-6 of the exact one.
 *
 * @param out Nine slots to overwrite, a new array where none is given.
 * @reference Ramamoorthi & Hanrahan (2001), "An Efficient Representation for
 *   Irradiance Environment Maps", SIGGRAPH 2001, equation 3.
 */
export function sphericalBasis(
  x: number,
  y: number,
  z: number,
  out: number[] = new Array<number>(9),
): number[] {
  out[0] = 0.282095;
  out[1] = 0.488603 * y;
  out[2] = 0.488603 * z;
  out[3] = 0.488603 * x;
  const scaledX: number = 1.092548 * x;
  out[4] = scaledX * y;
  out[5] = 1.092548 * y * z;
  out[6] = 0.315392 * (3 * z * z - 1);
  out[7] = scaledX * z;
  out[8] = 0.546274 * (x * x - y * y);
  return out;
}
