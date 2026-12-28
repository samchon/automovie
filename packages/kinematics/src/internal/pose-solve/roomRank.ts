import type { IStructuredRank } from "../ranked-program/IStructuredRank";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * The room around a pose as the first structured rank of a program: implicit diagonal bounds
 * for each unknown, then sparse linear limits that join several of them.
 *
 * @param radius Greatest change, as a part of the longest step of each unknown, or `null`
 *   without such a bound.
 * @param offsets From where the program counts each unknown.
 */
export function roomRank(
  freedoms: readonly IPoseProblem.IFreedom[],
  { least, most, lines }: Pick<IPoseBox, "least" | "most" | "lines">,
  radius: number | null,
  offsets: Float64Array,
): Extract<IStructuredRank, { readonly kind: "room" }> {
  const size: number = freedoms.length;
  const count: number = size + lines.length;
  const lower: Float64Array = new Float64Array(count).fill(-Infinity);
  const upper: Float64Array = new Float64Array(count);
  for (let unknown: number = 0; unknown < size; ++unknown) {
    const way: number = radius === null ? Infinity : radius * freedoms[unknown]!.step;
    const offset: number = offsets[unknown]!;
    lower[unknown] = Math.max(least[unknown]!, -way) + offset;
    upper[unknown] = Math.min(most[unknown]!, way) + offset;
  }
  const sparseLines: (readonly (readonly [unknown: number, share: number])[])[] = new Array(
    lines.length,
  );
  for (let index: number = 0; index < lines.length; ++index) {
    const { terms, room } = lines[index]!;
    sparseLines[index] = terms;
    let bound: number = room;
    for (let t: number = 0; t < terms.length; ++t) {
      const [unknown, share] = terms[t]!;
      bound += share * offsets[unknown]!;
    }
    upper[size + index] = bound;
  }
  return { kind: "room", lower, upper, lines: sparseLines };
}
