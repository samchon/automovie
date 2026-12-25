import type { IAutoMovieLoftContract } from "@automovie/interface";

/**
 * Admit a jet whose entries stay within a bound, or throw naming the producer.
 */
export function jet(
  producer: string,
  values: readonly number[],
  bound: number,
): IAutoMovieLoftContract.IJet {
  for (let i: number = 0; i < values.length; i++)
    if (!Number.isFinite(values[i]!) || !(Math.abs(values[i]!) <= bound))
      throw new Error(
        `${producer}: entry ${i} is ${values[i]}, outside the bound ${bound}`,
      );
  return values as IAutoMovieLoftContract.IJet;
}
