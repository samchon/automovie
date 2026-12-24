import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

/**
 * The same coupling with other names for its leaders, or undefined when one of them has none.
 *
 * @param name Gives the new name of a joint, or undefined for one that is not there.
 */
export function renameLeaders(
  follows: IAutoMovieAffordanceCoupling,
  name: (id: string) => string | undefined,
): IAutoMovieAffordanceCoupling | undefined {
  if (follows.type !== "sum") {
    const id: string | undefined = name(follows.id);
    return id === undefined ? undefined : { ...follows, id };
  }
  const terms = follows.terms.flatMap((term): IAutoMovieAffordanceCoupling.ITerm[] => {
    const id: string | undefined = name(term.id);
    return id === undefined ? [] : [{ ...term, id }];
  });
  return terms.length === follows.terms.length ? { ...follows, terms } : undefined;
}
