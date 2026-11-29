/*
 * Stop at an authoring member whose contract has landed but whose body its
 * owner lane has not written yet.
 *
 * Campaign #4329 lands every public owner's signature first, so migration
 * lanes compile against the real contract while the owner lanes fill the
 * bodies. A pending member throws a plain error naming itself and its lane. It
 * is not an `AutoMovieMotionHumanRefusal`, because nothing about the
 * composition is wrong. The member passes its own inputs so its signature
 * stays exactly the contract's. Each owner lane deletes its calls to this
 * helper as it implements the members, and the helper goes when the last call
 * does.
 */
export function pendingAuthoringMember(
  member: string,
  lane: string,
  inputs: readonly unknown[],
): never {
  throw new Error(
    `${member} is not implemented yet; lane ${lane} owns its body (campaign #4329; ${inputs.length} inputs)`,
  );
}
