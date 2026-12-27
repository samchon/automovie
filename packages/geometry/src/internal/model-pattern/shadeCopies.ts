import type {
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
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
  const world = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  let drawn: number = 0;
  for (let k: number = 0; k < faces.length; k += 3) {
    const [a, b, c] = [
      corners[faces[k]!]!,
      corners[faces[k + 1]!]!,
      corners[faces[k + 2]!]!,
    ];
    drawn += length(cross(subtract(b, a), subtract(c, a))) / 2;
  }
  // What a closed or a doubled surface draws counts once.
  const share: number = area / drawn;
  const columns = new Map<string, { i: number; height: number; covers: number }[]>();
  for (const i of tones.keys()) {
    const at: IAutoMovieVector3[] = corners.map(
      (_, k: number): IAutoMovieVector3 => {
        const from: number = 3 * (i * corners.length + k);
        return world({
          x: positions[from]!,
          y: positions[from + 1]!,
          z: positions[from + 2]!,
        });
      },
    );
    let [x, y, z, covers] = [0, 0, 0, 0];
    for (const p of at) {
      x += p.x / at.length;
      y += p.y / at.length;
      z += p.z / at.length;
    }
    for (let k: number = 0; k < faces.length; k += 3) {
      const [a, b, c] = [
        at[faces[k]!]!,
        at[faces[k + 1]!]!,
        at[faces[k + 2]!]!,
      ];
      covers += share *
        Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2;
    }
    const key: string = `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
    const column = columns.get(key);
    if (column) column.push({ i, height: y, covers });
    else columns.set(key, [{ i, height: y, covers }]);
  }
  for (const column of columns.values()) {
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
