import type { IAutoMovieModelTransmission } from "@automovie/interface";

/**
 * The same coupling with other names for its leaders, or undefined when one of them has none.
 *
 * @param name Gives the new name of a joint, or undefined for one that is not there.
 */
export function renameLeaders<From, To>(
  follows: IAutoMovieModelTransmission<From>,
  name: (id: From) => To | undefined,
): IAutoMovieModelTransmission<To> | undefined {
  if (follows.type !== "sum") {
    const id: To | undefined = name(follows.id);
    return id === undefined ? undefined : { ...follows, id };
  }
  const terms = follows.terms.flatMap((term): IAutoMovieModelTransmission.ITerm<To>[] => {
    const { times: by, ...read } = term;
    const id: To | undefined = name(read.id);
    const times: To | undefined = by === undefined ? undefined : name(by);
    if (id === undefined || (by !== undefined && times === undefined)) return [];
    return [{ ...read, id, ...(times === undefined ? {} : { times }) }];
  });
  return terms.length === follows.terms.length ? { ...follows, terms } : undefined;
}
