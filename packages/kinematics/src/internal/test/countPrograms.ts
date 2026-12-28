import { watchHost } from "./watchHost";

/** What every array of numbers of one type has from the host, `subarray` among it. */
const TYPED = Object.getPrototypeOf(Float64Array.prototype) as typeof Float64Array.prototype;

/**
 * Run an act and count the sparse quadratic programs that it solved and the entries of patterns that it checked.
 *
 * A solve cuts the bounds of its first answer from its unknowns once, by the only `subarray` that names a begin and
 * no end. A preparation checks each size, column and entry of its two patterns once, by `Number.isSafeInteger`, and
 * a solve checks none. The test of this function holds both to the solver itself.
 */
export function countPrograms<Answer>(act: () => Answer): countPrograms.ICounted<Answer> {
  const { value: { value, calls: cuts }, calls: checks } = watchHost(Number, "isSafeInteger", () =>
    watchHost(TYPED, "subarray", act));
  return { value, programs: cuts.filter(({ length }) => length === 1).length, checks: checks.length };
}

export namespace countPrograms {
  /** What an act answered and solved. */
  export interface ICounted<Answer> {
    /** What the act returned. */
    readonly value: Answer;

    /** The programs that it solved. */
    readonly programs: number;

    /** The entries of patterns that it checked, zero where it prepared none. */
    readonly checks: number;
  }
}
