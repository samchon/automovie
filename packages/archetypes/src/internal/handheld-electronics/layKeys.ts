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
        return {
          name,
          width,
          depth,
          x,
          row,
          site: key.length === 3 ? key[2] : key[0],
        };
      });
    }),
  );
  const whole: IKeyField.IRectangle = around(laid.flat());
  const centred = <T extends IKeyField.IPoint>(one: T): T => ({
    ...one,
    x: one.x - whole.x,
    row: one.row - whole.row,
  });
  return {
    width: whole.width,
    depth: whole.depth,
    keys: laid.flat().map(centred),
    blocks: laid.map((keys) => borderOf(keys).map(centred)),
  };
}

/**
 * The border of the keys of a block, level by level between the edges of its rows, from
 * its outermost key on each side. Levels of one width are one step of the border.
 */
function borderOf(
  keys: readonly IKeyField.IRectangle[],
): readonly IKeyField.IPoint[] {
  const edges: readonly number[] = [
    ...new Set(keys.flatMap(({ row, depth }) => [row - depth / 2, row + depth / 2])),
  ].sort((a, b) => a - b);
  const steps: { from: number; to: number; left: number; right: number }[] = [];
  edges.slice(1).forEach((to, index) => {
    const from: number = edges[index]!;
    const level = keys.filter(({ row, depth }) => Math.abs(row - (from + to) / 2) < depth / 2);
    if (level.length === 0) return;
    const { x, width } = around(level);
    const [left, right] = [x - width / 2, x + width / 2];
    const last = steps.at(-1);
    if (last && same(last.left, left) && same(last.right, right)) last.to = to;
    else steps.push({ from, to, left, right });
  });
  const border: readonly IKeyField.IPoint[] = [
    ...steps.flatMap(({ from, to, right }) => [{ x: right, row: from }, { x: right, row: to }]),
    ...[...steps].reverse().flatMap(({ from, to, left }) => [{ x: left, row: to }, { x: left, row: from }]),
  ];
  // Where a side goes straight on, the end of one step is the start of the next.
  return border.filter(({ x, row }, index) => {
    const before = border.at(index - 1)!;
    return !same(before.x, x) || !same(before.row, row);
  });
}

/** Whether two places in pitches are one, apart from what adding widths rounds. */
function same(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-9;
}

function around(keys: readonly IKeyField.IRectangle[]): IKeyField.IRectangle {
  const span = (
    middle: "x" | "row",
    size: "width" | "depth",
  ): readonly [middle: number, size: number] => {
    const low: number = Math.min(
      ...keys.map((key) => key[middle] - key[size] / 2),
    );
    const high: number = Math.max(
      ...keys.map((key) => key[middle] + key[size] / 2),
    );
    return [(low + high) / 2, high - low];
  };
  const [x, width] = span("x", "width");
  const [row, depth] = span("row", "depth");
  return { x, row, width, depth };
}
