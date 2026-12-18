import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

/** A paper cartridge upright on its ball end, its powder end on top. */
export function declareProjectileCartridge(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeProjectile.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const { length, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeProjectile.Dimension, number>
  >;
  return {
    id,
    name: STAGE_TOKEN_NAMES.cartridge,
    dimensions,
    parts: [
      {
        id: "paper",
        color: "#d8cfb8",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, diameter]),
          height: length,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "paper", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "paper",
          facing: {
            out: { x: 0, y: 0, z: -1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "precision",
        aperture: diameter,
      },
      {
        id: "end",
        kind: "surface",
        direction: "along",
        at: { part: "paper", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
