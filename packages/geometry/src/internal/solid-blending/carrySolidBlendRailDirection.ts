import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";

import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import type { ICarrySolidBlendRailAcross } from "./ICarrySolidBlendRailAcross";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import { prepareBlendRailChart } from "./prepareBlendRailChart";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/** The traced transverse field scaled by the local chord between the rails. */
export function carrySolidBlendRailDirection(
  across: readonly CarrySolidBlendRailV2[],
  jets: readonly Pick<IAutoMovieSolidSurface.IJet, "u" | "v">[],
  widths: readonly number[],
): ICarrySolidBlendRailAcross | null {
  const scale: number[] = across.map(([u, v], k) => {
    const j = jets[k]!;
    return (
      widths[k]! /
      Vector.norm(
        Vector.combine([
          [u, j.u],
          [v, j.v],
        ]),
      )
    );
  });
  // A vanishing across direction overflows its scale.
  if (scale.some((x: number): boolean => x <= 0 || x === Infinity)) return null;
  const field: ICarrySolidBlendRailChart = prepareBlendRailChart(
    across.map(([u, v], k) => [u * scale[k]!, v * scale[k]!]),
    undefined,
  );
  return { at: field.at, bounds: field.u.bounds };
}
