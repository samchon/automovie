import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import type { IKeyField } from "./IKeyField";

/** Read the place of each key from the blocks and rows in which an author states them. */
export function layKeys(
  blocks: readonly AutoMovieArchetypeDesktopKeyboard.IKeyBlock[],
): IKeyField {
  const half = (value: IKeyField.Pitches) => scaled<never>(0.5, value);
  const rows = blocks.flatMap((block) =>
    block.rows.map(({ row, left = 0, depth = 1, keys }) => {
      const start = sum<never>(block.left, left);
      const width = keys.reduce<IKeyField.Pitches>((span, key) => sum<never>(span, key[1]), 0);
      return {
        row,
        depth,
        keys,
        width,
        left: start,
        right: sum<never>(start, width),
        back: difference<never>(row, half(depth)),
        front: sum<never>(row, half(depth)),
      };
    }),
  );
  const edge = (side: "left" | "right" | "back" | "front") => {
    const outside = side === "left" || side === "back" ? smaller<never> : larger<never>;
    return rows.slice(1).reduce<IKeyField.Pitches>(
      (value, row) => outside(value, row[side]),
      rows[0]?.[side] ?? 0,
    );
  };
  const left = edge("left");
  const right = edge("right");
  const back = edge("back");
  const front = edge("front");
  const x = half(sum<never>(left, right));
  const z = half(sum<never>(back, front));
  return {
    width: difference<never>(right, left),
    depth: difference<never>(front, back),
    rows: rows.map((line) => ({
      x: difference<never>(half(sum<never>(line.left, line.right)), x),
      row: difference<never>(line.row, z),
      width: line.width,
      depth: line.depth,
    })),
    keys: rows.flatMap((line) => {
      let start: IKeyField.Pitches = difference<never>(line.left, x);
      return line.keys.map((key): IKeyField.IKey => {
        const [name, width] = key;
        const middle = sum<never>(start, half(width));
        start = sum<never>(start, width);
        return {
          name,
          width,
          depth: line.depth,
          x: middle,
          row: difference<never>(line.row, z),
          character: key.length === 3,
          site: key.length === 3 ? key[2] : key[0],
        };
      });
    }),
  };
}
