import type { IAutoMoviePartSlot } from "@automovie/interface";

/** Each receiver aligns only its own mount. Earlier constraints retain their original names. */
export function declarePartSlot(
  input: IAutoMoviePartSlot = {},
  receiver?: IAutoMoviePartSlot.IDemand,
): IAutoMoviePartSlot {
  if (receiver === undefined) return { ...input };
  if (input.demand === undefined) return { ...input, demand: receiver };
  const { demand, names } = input;
  return {
    ...input,
    prior: [...(input.prior ?? []), { demand, ...(names === undefined ? {} : { names }) }],
    demand: receiver,
  };
}
