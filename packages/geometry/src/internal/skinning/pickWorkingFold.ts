/**
 * Pick the fold that works a point in its next pass: the one with the greatest share in the pose
 * among those that still have passes left, the first one on a tie.
 *
 * The share of each pass is so the greatest of several continuous shares. It stays continuous where
 * two folds with other pass counts change places. The pick stands until the passes of its fold are
 * spent, because only spent folds drop out.
 *
 * @param gains How far the pose brings each fold in.
 * @param passes Passes of each fold.
 * @param folds The folds of the points, point after point.
 * @param shares The share of the point in each of `folds`.
 * @param start Where the folds of this point start.
 * @param end Where they end.
 * @param spent Passes that are done.
 * @returns The place in `folds` and `shares`, or -1 where nothing works the point any more.
 */
export function pickWorkingFold(
  gains: Float64Array,
  passes: Uint32Array,
  folds: Int32Array,
  shares: Float64Array,
  start: number,
  end: number,
  spent: number,
): number {
  let picked: number = -1;
  let best: number = 0;
  for (let at: number = start; at < end; ++at) {
    const fold: number = folds[at]!;
    if (passes[fold]! <= spent) continue;
    const share: number = gains[fold]! * shares[at]!;
    if (share <= best) continue;
    best = share;
    picked = at;
  }
  return picked;
}
