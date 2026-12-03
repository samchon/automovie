/*
 * Select the knots of a piecewise interpolation of a reference grid so that
 * every grid sample stays within its bound.
 *
 * Ramer-Douglas-Peucker subdivision (Ramer 1972; Douglas and Peucker 1973):
 * the grid's ends and the fixed knots split it into segments. A segment whose
 * interpolation between its two knots keeps every interior sample within the
 * bound is accepted. Otherwise its worst sample, the lowest index on a tie,
 * becomes a knot and both halves are checked again. Every check compares the
 * interpolation with the source sample itself, never with keys already
 * removed, so the bound holds at every grid sample and errors do not
 * accumulate as they do under a local three-key test (Godot
 * `Animation::_rotation_track_optimize`, scene/resources/animation.cpp, MIT).
 * Knots are retained at the fixed branch samples and added only where the
 * bound requires (AutoKnots, Vitenti et al. 2024).
 *
 * A segment's split depends only on its own two knots, so the result does not
 * depend on the order segments are checked. Adjacent samples form a segment
 * with nothing to check, so the subdivision ends after at most count - 2
 * splits.
 * Parameter count: The grid's sample count, at least one.
 * Parameter fixed: Grid indices that are knots whatever the error, such as
 * branch times; the first and last samples always are.
 * Parameter measure: The excess of one segment's interior samples: for the
 * interpolation between the knots `from` and `to`, a sample's error divided by
 * its bound. A sample exceeds the bound when its excess is greater than one; a
 * NaN excess, such as zero error over a zero bound, does not.
 * Returns: The knots' grid indices, ascending.
 */
export function selectMotionKnots(
  count: number,
  fixed: readonly number[],
  measure: selectMotionKnots.IMeasure,
): number[] {
  const knots: Uint8Array = new Uint8Array(count);
  knots[0] = 1;
  knots[count - 1] = 1;
  for (const index of fixed) knots[index] = 1;
  const pending: number[] = [];
  let previous: number = 0;
  for (let index: number = 1; index < count; ++index)
    if (knots[index] === 1) {
      pending.push(previous, index);
      previous = index;
    }
  while (pending.length !== 0) {
    const to: number = pending.pop()!;
    const from: number = pending.pop()!;
    if (to - from < 2) continue;
    const excess: selectMotionKnots.ISegment = measure(from, to);
    let worst: number = -1;
    let largest: number = 1;
    for (let sample: number = from + 1; sample < to; ++sample) {
      const value: number = excess(sample);
      if (value > largest) {
        largest = value;
        worst = sample;
      }
    }
    if (worst === -1) continue;
    knots[worst] = 1;
    pending.push(from, worst, worst, to);
  }
  const selected: number[] = [];
  for (let index: number = 0; index < count; ++index)
    if (knots[index] === 1) selected.push(index);
  return selected;
}

/*
 * The measure the knot selection reads.
 */
export namespace selectMotionKnots {
  /*
   * One interior sample's excess for the segment it was made for: its error
   * divided by its bound.
   */
  export type ISegment = (sample: number) => number;

  /*
   * Prepare the excess of the interpolation between the knots `from` and
   * `to`, read for each of their interior samples.
   */
  export type IMeasure = (from: number, to: number) => ISegment;
}
