import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

export function cutAmount(
  values: ReadonlyMap<string, number>,
  amount: IAutoMovieGarmentDeclaration.Amount,
): number {
  if (typeof amount === "number") return amount;
  const value: number | undefined = values.get(amount);
  if (value === undefined) throw new RangeError(`Missing figure ${amount}`);
  return value;
}
