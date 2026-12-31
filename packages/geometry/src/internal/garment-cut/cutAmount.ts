import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { ICutSource } from "./ICutSource";

export function cutAmount(
  values: ICutSource<number>,
  amount: IAutoMovieGarmentDeclaration.Amount,
): number {
  if (typeof amount === "number") return amount;
  const value: number | undefined = values.get(amount);
  if (value === undefined) throw new RangeError(`Missing figure ${amount}`);
  return value;
}
