
import { AutoMovieGeometryStationHermite } from "../../../geometry/curve/AutoMovieGeometryStationHermite";
import { cubicHermiteBasis } from "../../interpolation/interpolation/cubicHermiteBasis";
import { controls } from "../engineLoftCoefficientSource/controls";
import { weights as coefficientWeights } from "../engineLoftCoefficientSource/weights";
import type { Pick } from "./Pick";
import { readLoftChainLayerBracket } from "./readLoftChainLayerBracket";
import { sectionArrays } from "./sectionArrays";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftCoefficientSource } from "../../../geometry/loft/IAutoMovieLoftCoefficientSource";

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
      return AutoMovieGeometryStationHermite.combine(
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
    return AutoMovieGeometryStationHermite.combine(
      { value: av, slope: am, curvature: ac },
      { value: bv, slope: bm, curvature: bc },
      AutoMovieGeometryStationHermite.weights(
        u,
        H,
        differentiate ? 1 : 0,
        true,
      ),
    );

  // The derivative's division by H converts d/du back to d/ds.
  const basis: number[] = cubicHermiteBasis(u, differentiate ? 1 : 0);
  const unit: number = differentiate ? H : 1;
  const h00: number = basis[0]! / unit;
  const h10: number = basis[1]! / unit;
  const h01: number = basis[2]! / unit;
  const h11: number = basis[3]! / unit;

  // Slopes are per mm of height; H converts them to the unit parameter.
  return av.map(
    (c: number, k: number): number =>
      h00 * c + h10 * H * am[k]! + h01 * bv[k]! + h11 * H * bm[k]!,
  );
}
