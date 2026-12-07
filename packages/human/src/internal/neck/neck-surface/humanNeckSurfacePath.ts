import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieLoftChain } from "@automovie/interface";

import type { IHumanNeckSurfacePath } from "./IHumanNeckSurfacePath";

/**
 * Resolve a bracketed crossing of an actual centre path and a world height.
 * Adjacent principal intervals may report the same endpoint; that one address
 * is retained once. Distinct chain addresses remain distinct and are refused as
 * ambiguous, even when their heights happen to agree.
 */
export function humanNeckSurfacePath(
  chains: readonly IAutoMovieLoftChain[],
  height: number,
): IHumanNeckSurfacePath {
  const roots: IHumanNeckSurfacePath[] = [];
  function add(chain: IAutoMovieLoftChain, station: number): void {
    if (
      !roots.some(
        (root: IHumanNeckSurfacePath): boolean =>
          root.chain === chain && Math.abs(root.station - station) <= 1e-6,
      )
    )
      roots.push({ chain, station });
  }

  for (const chain of chains)
    for (let i: number = 1; i < chain.layers.length; ++i) {
      let lo: number = chain.layers[i - 1]!.y;
      let hi: number = chain.layers[i]!.y;
      let a: number = AutoMovieEngineLoftChain.axis(chain, lo)[1] - height;
      const b: number = AutoMovieEngineLoftChain.axis(chain, hi)[1] - height;
      if (Math.abs(a) <= 1e-6) add(chain, lo);
      if (Math.abs(b) <= 1e-6) add(chain, hi);
      if (Math.abs(a) <= 1e-6 || Math.abs(b) <= 1e-6 || a * b >= 0) continue;

      // A source interval brackets the target; no world-Y/station identity is used.
      for (let iteration: number = 0; iteration < 64; ++iteration) {
        const mid: number = (lo + hi) / 2;
        const value: number = AutoMovieEngineLoftChain.axis(chain, mid)[1] - height;
        if (Math.abs(value) <= 1e-6 || hi - lo <= 1e-6) {
          hi = mid;
          lo = mid;
          break;
        }
        if (a * value < 0) hi = mid;
        else {
          lo = mid;
          a = value;
        }
      }
      add(chain, (lo + hi) / 2);
    }

  if (roots.length !== 1)
    throw new Error(
      `Exterior display height ${height} has ${roots.length} source crossings`,
    );
  return roots[0]!;
}
