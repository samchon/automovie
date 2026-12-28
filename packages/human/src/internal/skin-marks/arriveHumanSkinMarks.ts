import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Visit in their order the marks that a triangle holds, each with the share of the full amount
 * at which it comes.
 *
 * The marks come as a Poisson process, so the way from one to the next is an exponential draw
 * of its own. A mark takes one number and one logarithm, and one more number ends the visit.
 * Another mean scales every arrival alike and leaves the order as it is.
 *
 * @param mean How many marks the full amount is expected to hold here, more than zero.
 * @param until Share of the full amount at which the visit ends.
 * @param draw Four uniform numbers in `(0, 1)` of the block with this index.
 * @param visit Takes the index of the mark and its arrival, which lies below `until`.
 * @reference Devroye 1986, "Non-Uniform Random Variate Generation", VI.1.2: the exponential
 *   ways between the points of a homogeneous Poisson process
 */
export function arriveHumanSkinMarks(
  mean: number,
  until: number,
  draw: (block: number) => readonly number[],
  visit: (mark: number, arrival: number) => void,
): void {
  let block: readonly number[] = [];
  let arrival: number = 0;
  for (let mark: number = 0; ; ++mark) {
    if (mark % 4 === 0) block = draw(mark / 4);
    arrival -= AutoMovieGeometryMath.log(block[mark % 4]!) / mean;
    if (!(arrival < until)) return;
    visit(mark, arrival);
  }
}
