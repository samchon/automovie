import type { IAutoMovieLoftContract } from "@automovie/interface";

export function jet(
  producer: string,
  values: readonly number[],
  bound: number,
): IAutoMovieLoftContract.IJet {
  for (let i: number = 0; i < values.length; i++)
    if (Math.abs(values[i]!) > bound)
      throw new Error(
        `${producer}: entry ${i} is ${values[i]}, outside the bound ${bound}`,
      );
  return values as IAutoMovieLoftContract.IJet;
}
