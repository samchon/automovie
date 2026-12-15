import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftCoefficientSource,
} from "@automovie/interface";

import { AutoMovieCoreStationHermite } from "../../../geometry/curve/AutoMovieCoreStationHermite";
import { powBinary64 } from "../../binary64/binary64Operations";
import { controls } from "../engineLoftCoefficientSource/controls";
import { weights as coefficientWeights } from "../engineLoftCoefficientSource/weights";
import type { Pick } from "./Pick";
import { readLoftChainLayerBracket } from "./readLoftChainLayerBracket";
import { sectionArrays } from "./sectionArrays";

/**
 * Interpolate layer arrays at a station by cubic Hermite.
 *
 * With `differentiate`, returns the station derivative.
 */
export function hermite(
  chain: IAutoMovieLoftChain,
  y: number,
  differentiate: boolean,
  pick: Pick = sectionArrays,
  bracket: readonly [number, number] = readLoftChainLayerBracket(chain, y),
): number[] {
  const layers: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
  const [lo, hi] = bracket;
  if (pick === sectionArrays) {
    const source: IAutoMovieLoftCoefficientSource.IControls | null =
      controls(chain, y, bracket);
    if (source !== null)
      return AutoMovieCoreStationHermite.combine(
        source.a,
        source.b,
        coefficientWeights(
          source,
          differentiate ? 1 : 0,
        ),
      );
  }

  const [av, am]: [readonly number[], readonly number[]] = pick(layers[lo]!);
  const [bv, bm]: [readonly number[], readonly number[]] = pick(layers[hi]!);
  const a: IAutoMovieLoftChain.ILayer = layers[lo]!;
  const b: IAutoMovieLoftChain.ILayer = layers[hi]!;
  const H: number = b.y - a.y;
  const u: number = Math.min(1, Math.max(0, (y - a.y) / H));

  // Layers that carry second derivatives (a feature chain expanded with
  // its jets) take the quintic rule; the cubic below stays as it was.
  const ac: number[] | undefined =
    pick === sectionArrays ? a.curvatures : a.liftCurvatures;
  const bc: number[] | undefined =
    pick === sectionArrays ? b.curvatures : b.liftCurvatures;
  if (ac !== undefined && bc !== undefined)
    return AutoMovieCoreStationHermite.combine(
      { value: av, slope: am, curvature: ac },
      { value: bv, slope: bm, curvature: bc },
      AutoMovieCoreStationHermite.weights(
        u,
        H,
        differentiate ? 1 : 0,
        true,
      ),
    );

  // Cubic Hermite basis on the unit interval, or its derivative divided by
  // H, which converts d/du back to d/ds.
  const cube: number = differentiate ? 0 : powBinary64(u, 3);
  const h00: number = differentiate
    ? (6 * u ** 2 - 6 * u) / H
    : 2 * cube - 3 * u ** 2 + 1;
  const h10: number = differentiate
    ? (3 * u ** 2 - 4 * u + 1) / H
    : cube - 2 * u ** 2 + u;
  const h01: number = differentiate
    ? (-6 * u ** 2 + 6 * u) / H
    : -2 * cube + 3 * u ** 2;
  const h11: number = differentiate
    ? (3 * u ** 2 - 2 * u) / H
    : cube - u ** 2;

  // Slopes are per mm of height; H converts them to the unit parameter.
  return av.map(
    (c: number, k: number): number =>
      h00 * c + h10 * H * am[k]! + h01 * bv[k]! + h11 * H * bm[k]!,
  );
}
