import type { IPartMember } from "../mechanism/IPartMember";
import type { PartPoint } from "../mechanism/PartPoint";
import { plus } from "../mechanism/plus";
import { pressedKey } from "./pressedKey";

/**
 * Square keys in rows on an upright face toward `+Z`, `key1` and on from the upper left as a
 * person before them reads, each pressed in by its own slide.
 *
 * @param field Keys side by side and one above another, the way from one to the next, the side
 *   of a cap, how far it stands out and how far it goes in, metres.
 * @param middle The middle of the field on the face that carries the caps.
 */
export function keyField(
  field: Readonly<{
    columns: number;
    rows: number;
    pitch: number;
    size: number;
    depth: number;
    travel: number;
  }>,
  middle: PartPoint,
): Readonly<Record<string, IPartMember>> {
  const { columns, rows, pitch, size, depth, travel } = field;
  const [x, y, z] = middle;
  const keys: Record<string, IPartMember> = {};
  for (let row = 0; row < rows; ++row)
    for (let column = 0; column < columns; ++column) {
      const name: string = `key${row * columns + column + 1}`;
      keys[name] = pressedKey(
        name,
        [size, size],
        [
          plus(x, (column - 0.5 * (columns - 1)) * pitch),
          plus(y, (0.5 * (rows - 1) - row) * pitch),
          z,
        ],
        depth,
        travel,
      );
    }
  return keys;
}
