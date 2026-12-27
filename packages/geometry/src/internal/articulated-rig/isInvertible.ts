import type { IJointLaw } from "./IJointLaw";

/** Whether each place of a follower comes from one place of its only leader. */
export function isInvertible<Id>(
  terms: readonly IJointLaw.ITerm<Id>[],
): boolean {
  const [term, ...others] = terms;
  if (!term || others.length > 0 || term.times !== undefined) return false;
  if (term.type === "ratio") return term.ratio !== 0;
  const steps: readonly number[] = term.table.slice(1).map((row, i) =>
    Math.sign(row.follower - term.table[i]!.follower),
  );
  return steps.length > 0 &&
    steps[0] !== 0 &&
    steps.every((step) => step === steps[0]);
}
