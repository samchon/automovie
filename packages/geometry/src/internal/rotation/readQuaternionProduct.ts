/** Read the scalar-last Hamilton product without packing either input. */
export function readQuaternionProduct<Result>(
  ax: number, ay: number, az: number, aw: number,
  bx: number, by: number, bz: number, bw: number,
  read: (x: number, y: number, z: number, w: number) => Result,
): Result {
  return read(
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  );
}
