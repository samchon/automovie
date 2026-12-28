import type {
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross, length, subtract } from "../vectors/vector3";

/**
 * Darken the tones of scattered copies by what stands straight above each.
 *
 * The copies are sorted into square columns by their middles. In a column every copy
 * keeps the light that the one-sided area of the higher ones, seen from above, leaves
 * of the column's section.
 */
export function shadeCopies(
  tones: number[],
  { cell }: IAutoMovieModelShapePattern.IShade,
  copies: {
    readonly frame: IAutoMovieTransform;

    /** Of all the copies, in the frame. */
    readonly positions: readonly number[];

    /** Of one copy. */
    readonly faces: ArrayLike<number>;

    /** Of the element, which has the one-sided `area`. */
    readonly corners: readonly IAutoMovieVector3[];
    readonly area: number;
  },
): void {
  const section: number = (cell * cell);
  // The square of a cell can leave binary64 at either end.
  if (cell <= 0 || section <= 0 || section === Infinity)
    throw new RangeError("Invalid shade cell of scattered copies");
  const { frame, positions, faces, corners, area } = copies;
  const cornerCount: number = corners.length;
  const invCornerCount: number = cornerCount > 0 ? 1 / cornerCount : 0;
  const { x: qx, y: qy, z: qz, w: qw } = frame.rotation;
  const { x: tx, y: ty, z: tz } = frame.translation;
  let drawn: number = 0;
  for (let k: number = 0; k < faces.length; k += 3) {
    const a: IAutoMovieVector3 = corners[faces[k]!]!;
    const b: IAutoMovieVector3 = corners[faces[k + 1]!]!;
    const c: IAutoMovieVector3 = corners[faces[k + 2]!]!;
    drawn += length(cross(subtract(b, a), subtract(c, a))) / 2;
  }
  // What a closed or a doubled surface draws counts once.
  const halfShare: number = (area / drawn) * 0.5;
  const atBuf: Float64Array = new Float64Array(3 * cornerCount);
  const columns: Map<number, Map<number, { i: number; height: number; covers: number }[]>> = new Map();
  for (let i: number = 0; i < tones.length; ++i) {
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    const base: number = 3 * i * cornerCount;
    for (let k: number = 0; k < cornerCount; ++k) {
      const from: number = base + 3 * k;
      const vx: number = positions[from]!;
      const vy: number = positions[from + 1]!;
      const vz: number = positions[from + 2]!;
      // Exact quaternion vector rotation `v + 2 * q.w * (q x v) + 2 * (q x (q x v))` + translation.
      const cx: number = 2 * (qy * vz - qz * vy);
      const cy: number = 2 * (qz * vx - qx * vz);
      const cz: number = 2 * (qx * vy - qy * vx);
      const wx: number = tx + (vx + qw * cx + (qy * cz - qz * cy));
      const wy: number = ty + (vy + qw * cy + (qz * cx - qx * cz));
      const wz: number = tz + (vz + qw * cz + (qx * cy - qy * cx));
      atBuf[3 * k] = wx;
      atBuf[3 * k + 1] = wy;
      atBuf[3 * k + 2] = wz;
      sx += wx;
      sy += wy;
      sz += wz;
    }
    const x: number = sx * invCornerCount;
    const y: number = sy * invCornerCount;
    const z: number = sz * invCornerCount;
    let covers: number = 0;
    for (let k: number = 0; k < faces.length; k += 3) {
      const fa: number = 3 * faces[k]!;
      const fb: number = 3 * faces[k + 1]!;
      const fc: number = 3 * faces[k + 2]!;
      covers += halfShare *
        Math.abs(
          (atBuf[fb]! - atBuf[fa]!) * (atBuf[fc + 2]! - atBuf[fa + 2]!) -
            (atBuf[fb + 2]! - atBuf[fa + 2]!) * (atBuf[fc]! - atBuf[fa]!),
        );
    }
    const gx: number = Math.floor(x / cell);
    const gz: number = Math.floor(z / cell);
    let row = columns.get(gx);
    if (row === undefined) {
      row = new Map();
      columns.set(gx, row);
    }
    const column = row.get(gz);
    if (column) column.push({ i, height: y, covers });
    else row.set(gz, [{ i, height: y, covers }]);
  }
  for (const row of columns.values()) {
    for (const column of row.values()) {
      column.sort((a, b) => b.height - a.height);
      let above: number = 0;
      for (let k: number = 0; k < column.length;) {
        const { height } = column[k]!;
        const left: number = Math.max(0, 1 - above / section);
        // Copies as high as each other take no light from each other.
        while (column[k]?.height === height) {
          const { i, covers } = column[k++]!;
          tones[i] = tones[i]! * left;
          above += covers;
        }
      }
    }
  }
}
