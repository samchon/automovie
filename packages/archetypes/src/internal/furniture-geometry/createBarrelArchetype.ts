import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";
import { BARREL_BANDS } from "./BARREL_BANDS";
import { BARREL_DRUMS } from "./BARREL_DRUMS";
import { BARREL_UNITS } from "./BARREL_UNITS";

/** An upright empty barrel with its axis along model `+Y`. */
export function createBarrelArchetype(
  params: AutoMovieArchetypeBarrel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarrel.Affordance,
  AutoMovieArchetypeBarrel.Dimension
> {
  const { kind, model, location, id, ...fixed } = params;
  const mass = { dimension: "mass" } as const;
  const height = { dimension: "height" } as const;
  const radius = { operator: "*", left: 0.5, right: { dimension: "diameter" } } as const;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeBarrel.Dimension> = {
    family: "barrel",
    units: BARREL_UNITS,
    seed,
    fixed,
    choices: { kind: { value: kind, options: {
      steelDrum: {
        bands: BARREL_BANDS.steelDrum,
        choices: { model: { value: model, options: {
          DWG20459: { figures: BARREL_DRUMS.steelDrum!.DWG20459 },
          DWG20443: { figures: BARREL_DRUMS.steelDrum!.DWG20443 },
        } } },
      },
      keg: {
        bands: BARREL_BANDS.keg,
        limits: { mass: {
          required: true, minimum: 0, maximum: null, open: "minimum",
          unit: "kg", source: "Measured empty keg.",
        } },
      },
    } } },
  };
  return {
    type: "model", location, id: id ?? "barrel",
    name: kind === "keg" ? "keg" : "steel drum",
    draw,
    parts: [
      {
        id: kind,
        shape: { type: "cylinder", radius, height },
        color: kind === "keg" ? "#b9bec4" : "#4a6b8a",
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
    ],
    sites: [
      ...(
        [
          ["left", "max", 1],
          ["right", "min", -1],
        ] as const
      ).map(
        ([
          side,
          end,
          out,
        ]): IAutoMovieModelSite<AutoMovieArchetypeBarrel.Affordance> => ({
          id: side,
          kind: "handle",
          symmetry: "none",
          at: {
            part: kind,
            align: { x: end, y: "max" },
            facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "two-hand",
        }),
      ),
      {
        id: "top",
        kind: "stack-top",
        at: { part: kind, align: { y: "max" } },
      },
    ],
    physics: { mass, material: "steel", rests: "steel" },
  };
}
