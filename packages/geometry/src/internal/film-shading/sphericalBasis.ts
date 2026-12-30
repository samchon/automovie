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
