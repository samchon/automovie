import type { IAutoMovieLoftChain } from "@automovie/interface";

export function neighboured(
  built: readonly (IAutoMovieLoftChain.ILayer | null)[],
  stations: readonly number[],
): IAutoMovieLoftChain.ILayer[] {
  const valid: number[] = built.flatMap(
    (l: IAutoMovieLoftChain.ILayer | null, k: number): number[] =>
      l === null ? [] : [k],
  );
  if (valid.length === 0) throw new Error("No leg layer keeps its contract");
  return built.map(
    (
      l: IAutoMovieLoftChain.ILayer | null,
      k: number,
    ): IAutoMovieLoftChain.ILayer => {
      if (l !== null) return l;
      const near: number = valid.reduce((a: number, b: number): number =>
        Math.abs(b - k) < Math.abs(a - k) ? b : a,
      );
      return { ...built[near]!, y: stations[k]! };
    },
  );
}
