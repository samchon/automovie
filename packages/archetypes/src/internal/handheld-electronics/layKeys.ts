import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import type { IKeyField } from "./IKeyField";

/** Read the place of each key from the blocks and rows in which an author states them. */
export function layKeys(
  blocks: readonly AutoMovieArchetypeDesktopKeyboard.IKeyBlock[],
): IKeyField {
  const laid: readonly (readonly IKeyField.IKey[])[] = blocks.map((block) =>
    block.rows.flatMap(({ row, left = 0, depth = 1, keys }) => {
      let edge: number = block.left + left;
      return keys.map((key): IKeyField.IKey => {
        const [name, width] = key;
        const x: number = edge + width / 2;
        edge += width;
        return { name, width, depth, x, row, site: key.length === 3 ? key[2] : key[0] };
      });
    }),
  );
  const whole: IKeyField.IRectangle = around(laid.flat());
  const centred = <T extends IKeyField.IRectangle>(one: T): T => ({
    ...one,
    x: one.x - whole.x,
    row: one.row - whole.row,
  });
  return {
    width: whole.width,
    depth: whole.depth,
    keys: laid.flat().map(centred),
    blocks: laid.map((keys) => centred(around(keys))),
  };
}

function around(keys: readonly IKeyField.IRectangle[]): IKeyField.IRectangle {
  const span = (middle: "x" | "row", size: "width" | "depth"): readonly [middle: number, size: number] => {
    const low: number = Math.min(...keys.map((key) => key[middle] - key[size] / 2));
    const high: number = Math.max(...keys.map((key) => key[middle] + key[size] / 2));
    return [(low + high) / 2, high - low];
  };
  const [x, width] = span("x", "width");
  const [row, depth] = span("row", "depth");
  return { x, row, width, depth };
}
