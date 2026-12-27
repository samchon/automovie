import type { IJointLaw } from "./IJointLaw";

/**
 * The same law with other names for its joints, or undefined when one of them has none.
 *
 * @param name Gives the new name of a joint, or undefined for one that is not there.
 */
export function renameLaw<From, To>(
  law: IJointLaw<From>,
  name: (id: From) => To | undefined,
): IJointLaw<To> | undefined {
  const own: To | undefined = name(law.id);
  const terms = law.terms.flatMap((term): IJointLaw.ITerm<To>[] => {
    const { times: by, ...read } = term;
    const id: To | undefined = name(read.id);
    const times: To | undefined = by === undefined ? undefined : name(by);
    if (id === undefined || (by !== undefined && times === undefined))
      return [];
    return [{ ...read, id, ...(times === undefined ? {} : { times }) }];
  });
  return own !== undefined && terms.length === law.terms.length
    ? { ...law, id: own, terms }
    : undefined;
}
