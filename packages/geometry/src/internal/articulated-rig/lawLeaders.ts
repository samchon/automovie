import type { IJointLaw } from "./IJointLaw";

/** Every joint that a follower reads, with those that multiply a term of another. */
export function lawLeaders<Id>(
  { terms }: Pick<IJointLaw<Id>, "terms">,
): readonly Id[] {
  return terms.flatMap(({ id, times }) => (times === undefined
    ? [id]
    : [id, times]));
}
