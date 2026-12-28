/**
 * Iteration cap on contact-discovery rounds per body within one leg (dimensionless count,
 * valid across all rig scales).
 *
 * Each round adds at most one touch to a body. Capping at 8 prevents infinite Zeno bounce
 * sequences from hanging compilation; upon reaching the limit, the best contact sequence
 * found so far is kept and the remaining bounce is reported as a finding.
 */
export const TOUCHES_OF_BODY: number = 8;
