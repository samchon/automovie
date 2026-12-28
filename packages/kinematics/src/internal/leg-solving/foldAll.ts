import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { meetsCorrection } from "../least-work/meetsCorrection";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ITimed } from "./ITimed";

/**
 * Lay corrections on a movement, also such as change one number at one time.
 *
 * One fold takes corrections of a body that follow each other or move unlike joints. One that meets
 * an earlier one is laid on by a fold behind it.
 */
export function foldAll(
  { passes, staging: { staging: { tolerance } }, demand, replay }: Pick<ITimed, "passes" | "staging" | "demand" | "replay">,
  pieces: readonly IAutoMovieResolvedPieces[],
  corrections: readonly IAutoMovieResolvedPieces[],
  finished?: ReadonlySet<IAutoMovieResolvedPieces>,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  // Only sections restored verbatim can bypass folding. A piece straddling
  // the cut must keep its full cubic, including the extrema before the cut.
  const skip = finished !== undefined && finished.size > 0;
  let sum: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = {
    success: true,
    value: skip ? pieces.filter((piece) => !finished.has(piece)) : pieces,
  };
  // Insert in declaration order. The interval tree only visits earlier
  // pieces that can overlap and still increase this piece's fold.
  const folds: IAutoMovieResolvedPieces[][] = [];
  const byBody = new Map<number, number[]>();
  for (const [index, piece] of corrections.entries()) {
    const list = byBody.get(piece.body);
    if (list) list.push(index);
    else byBody.set(piece.body, [index]);
  }
  const order = new Int32Array(corrections.length);
  for (const list of byBody.values())
    if (list.length > 1) orderFolds(corrections, list, order);
  for (const [index, piece] of corrections.entries())
    (folds[order[index]!] ??= []).push(piece);
  let warnings: StagedFinding[] | undefined;
  for (const now of folds) {
    if (!sum.success) break;
    sum =
      passes.foldMotion({ pieces: sum.value, corrections: now, demand: demand ?? null, tolerance, ...(replay && { replay }) });
    if (sum.warnings?.length) (warnings ??= []).push(...sum.warnings);
  }
  if (warnings) sum = { ...sum, warnings };
  if (!skip || !sum.success) return sum;
  const folded = sum.value;
  let index = 0;
  return {
    success: true,
    value: pieces.map((piece) => finished.has(piece) ? piece : folded[index++]!),
    ...(warnings && { warnings }),
  };
}

/** Each node keeps the last end and the highest fold already inserted below it. */
function orderFolds(
  pieces: readonly IAutoMovieResolvedPieces[],
  indices: readonly number[],
  order: Int32Array,
): void {
  const rows = indices.map((index) => {
    const { start, end } = pieces[index]!.interval;
    return { index, start, end, leaf: 0 };
  });
  const sorted = [...rows].sort((a, b) => a.start - b.start);
  let size = 1;
  while (size < rows.length) size *= 2;
  const ends = new Float64Array(2 * size).fill(-Infinity);
  const heights = new Int32Array(2 * size);
  for (const [index, row] of sorted.entries()) row.leaf = size + index;
  for (const { index, start, end, leaf } of rows) {
    let fold = 0;
    const visit = (node: number, first: number, width: number): void => {
      if (heights[node]! <= fold || ends[node]! <= start || sorted[first]!.start >= end) return;
      if (width === 1) {
        if (meetsCorrection(pieces[index]!, pieces[sorted[first]!.index]!)) fold = heights[node]!;
        return;
      }
      const left = 2 * node;
      const half = width / 2;
      if (heights[left]! >= heights[left + 1]!) {
        visit(left, first, half);
        visit(left + 1, first + half, half);
      } else {
        visit(left + 1, first + half, half);
        visit(left, first, half);
      }
    };
    visit(1, 0, size);
    order[index] = fold;
    for (let node = leaf; node > 0; node >>= 1) {
      ends[node] = Math.max(ends[node]!, end);
      heights[node] = Math.max(heights[node]!, fold + 1);
    }
  }
}
