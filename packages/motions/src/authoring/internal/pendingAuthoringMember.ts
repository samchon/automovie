/*
 * Stop at an authoring member whose contract has landed but whose body has
 * not: a plain error naming the member, not an `AutoMovieMotionHumanRefusal`,
 * since nothing about the composition is wrong. The member passes its owner
 * and its own inputs, so its signature stays exactly the contract's; neither
 * is shown. Each member stops calling this as its body lands, and the helper
 * goes when the last call does.
 */
export function pendingAuthoringMember(
  member: string,
  _owner: string,
  _inputs: readonly unknown[],
): never {
  throw new Error(`${member} is not implemented yet`);
}
