import type { IKeyField } from "../handheld-electronics/IKeyField";

/** A free strip of a board, from its edge where a side is `null`, in pitches. */
interface IBoardStrip {
  readonly left: number | null;
  readonly right: number | null;
  readonly from: number;
  readonly to: number;
}

/**
 * The strips of a board between, beside and round the blocks of its keys, row by row from the
 * far side. The strips in front of the first row and behind the last one are not among them.
 */
export function boardStrips(field: IKeyField): readonly IBoardStrip[] {
  const levels: readonly number[] = [
    ...new Set(field.blocks.flatMap((block) => block.map(({ row }) => row))),
  ].sort((a, b) => a - b);
  const strips: IBoardStrip[] = [];
  levels.slice(1).forEach((to, index) => {
    const from: number = levels[index]!;
    if (to - from < ROUNDING) return;
    const covered = field.blocks
      .flatMap((block) => {
        // A border has one step at each level, so its sides there are a left and a right one.
        const sides: readonly number[] = block.flatMap(({ x, row }, corner) => {
          const next = block[(corner + 1) % block.length]!;
          const middle: number = (from + to) / 2;
          return (row - middle) * (next.row - middle) < 0 ? [x] : [];
        });
        return sides.length === 0 ? [] : [[Math.min(...sides), Math.max(...sides)] as const];
      })
      .sort(([a], [b]) => a - b);
    let left: number | null = null;
    for (const [begin, end] of covered) {
      if (left === null || begin - left > ROUNDING) strips.push({ left, right: begin, from, to });
      left = end;
    }
    strips.push({ left, right: null, from, to });
  });
  return strips;
}

/** What adding widths rounds, in pitches. */
const ROUNDING: number = 1e-9;
