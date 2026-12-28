/**
 * What stands for the pass in the address of a statement beside the passes of a cycle. Both are
 * below 0, so neither is ever the number of a pass.
 */
export const BESIDE_PASSES: Readonly<Record<"before" | "after", number>> = {
  before: -1,
  after: -2,
};
