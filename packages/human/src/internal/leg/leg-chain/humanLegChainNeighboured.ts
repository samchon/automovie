import type { IAutoMovieLoftChain } from "@automovie/interface";

/**
 * Layers with each broken one replaced by its nearest valid neighbour's row
 * at its own station: the base row rule of the totality contract, so a broken
 * layer leaves a flat band and never an undefined surface.
 *
 * @param built The layers, a broken one as null.
 * @param stations Their stations, mm.
 * @throws When no layer is valid, since no neighbour can then stand in.
 */
export function humanLegChainNeighboured(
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
