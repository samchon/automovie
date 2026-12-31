import type { AutoMovieCompilerSide, IAutoMovieWorkObserver } from "@automovie/interface";

import type { ICurveTerm } from "./ICurveTerm";
import { readTerm } from "./readTerm";
import { sumTerms } from "./sumTerms";

/**
 * Sum successive readings of a track in declaration order. Only a finished prefix
 * can be combined without changing how the additions round. A term which starts
 * away from zero also contributes before its first knot.
 *
 * The caller may append corrections between readings. An earlier question leaves
 * the forward traversal alone, including a left limit after a right limit.
 *
 * @param work Charged the terms before they are ordered, and before each reading the ones that it adds.
 */
export function prepareTermSum(
  terms: readonly ICurveTerm[],
  width: number,
  work?: IAutoMovieWorkObserver,
): (second: number, side: AutoMovieCompilerSide) => ReturnType<typeof sumTerms> {
  if (terms.length < 2) {
    let many: ReturnType<typeof prepareTermSum> | undefined;
    return (second, side) => {
      if (terms.length < 2) {
        work?.debit("operations", terms.length);
        return sumTerms(terms, width, second, side);
      }
      many ??= prepareTermSum(terms, width, work);
      return many(second, side);
    };
  }
  work?.debit("operations", terms.length);
  const starts = terms.map((term, index) => ({
    index,
    second: term.coefficients[0] === 0 ? term.times[0]! : -Infinity,
  })).sort((a, b) => a.second - b.second);
  const finished = new Float64Array(width);
  const running: number[] = [];
  const ends = new Map<number, number>();
  let first = 0;
  let next = 0;
  let count = terms.length;
  let last = -Infinity;
  let right = false;
  return (second, side) => {
    if (second < last || (second === last && right && side === "left")) {
      work?.debit("operations", terms.length);
      return sumTerms(terms, width, second, side);
    }
    last = second;
    right = side === "right";
    while (next < starts.length && starts[next]!.second <= second) {
      const { index } = starts[next++]!;
      let at = running.length;
      while (at > 0 && running[at - 1]! > index) --at;
      running.splice(at, 0, index);
    }
    // Bows and passages added since the preceding question follow the original sum.
    while (count < terms.length) running.push(count++);
    work?.debit("operations", running.length);
    let retired = 0;
    while (running[retired] === first) {
      const term = terms[first]!;
      const end = term.times.at(-1)!;
      if (second < end || (second === end && !right)) break;
      const value = ends.get(first) ?? readTerm(term, second, side)[0];
      ends.delete(first);
      for (let c = 0; c < width; ++c)
        finished[c] = finished[c]! + term.sizes[c]! * value;
      ++first;
      ++retired;
    }
    if (retired) running.splice(0, retired);
    const values = finished.slice();
    const rates = new Float64Array(width);
    for (const index of running) {
      const term = terms[index]!;
      // An earlier, longer term can delay the fold. Its successors still
      // contribute in their old places without rereading their last pieces.
      const end = term.times.at(-1)!;
      if (second > end || (second === end && right)) {
        let value = ends.get(index);
        if (value === undefined) {
          value = readTerm(term, second, side)[0];
          ends.set(index, value);
        }
        for (let c = 0; c < width; ++c)
          values[c] = values[c]! + term.sizes[c]! * value;
        continue;
      }
      const [value, rate] = readTerm(term, second, side);
      for (let c = 0; c < width; ++c) {
        values[c] = values[c]! + term.sizes[c]! * value;
        rates[c] = rates[c]! + term.sizes[c]! * rate;
      }
    }
    return { values, rates };
  };
}
