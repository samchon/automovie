/*
 * Stop at an authoring member whose contract has landed but whose body has
 * not: a plain error naming the member, not an `AutoMovieMotionHumanRefusal`,
 * since nothing about the composition is wrong. The member passes its
 * own inputs, so its signature stays exactly the contract's; they are not
 * shown. Each member stops calling this as its body lands, and the helper
 * goes when the last call does.
 */
export function pendingAuthoringMember(
  member: string,
  _inputs: readonly unknown[],
): never {
  throw new Error(`${member} is not implemented yet`);
}
