import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { touching } from "../contact-surfaces/touching";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

/** A paper cartridge upright on its ball end, its powder end on top. */
export function declareProjectileCartridge(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeProjectile.Dimension>,
  params: AutoMovieArchetypeProjectile.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "projectile",
    name: STAGE_TOKEN_NAMES.cartridge,
    draw,
    parts: [
      {
        id: "paper",
        color: "#d8cfb8",
        shape: {
          type: "cylinder",
          radius,
          height: length,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "paper", align: { y: "min" } } },
    ],
    sites: touching([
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
    ]),
    physics: params.material === undefined
      ? { mass, material: "composite", acoustic: "metal" }
      : { mass, material: params.material },
  };
}
