import type { ILoftExactWitness } from "./ILoftExactWitness";

interface INearestScratch {
  readonly stack: number[];
  readonly least: number[];
  readonly shared: Float64Array;
  readonly winners: (ILoftExactWitness | undefined)[];
}

/** One sequential batch owns its traversal stack and exact tie witnesses. */
export function createNearestScratch(): INearestScratch {
  return { stack: [], least: [], shared: new Float64Array(3), winners: [] };
}
