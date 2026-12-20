import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { CLEANING_BANDS } from "./CLEANING_BANDS";
import { CLEANING_UNITS } from "./CLEANING_UNITS";

/** A cloth folded flat, or a sponge, lying over the origin. */
export function createCleaningArchetype(
  params: AutoMovieArchetypeCleaning.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCleaning.Affordance,
  AutoMovieArchetypeCleaning.Dimension
> {
  const draw: IAutoMovieModelDraw<
    AutoMovieArchetypeCleaning.Dimension,
    { kind: AutoMovieArchetypeCleaning.Kind }
  > = {
    family: "cleaning",
    units: CLEANING_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          cloth: { bands: CLEANING_BANDS.cloth },
          sponge: {
            bands: CLEANING_BANDS.sponge,
            limits: {
              mass: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "kg",
                source: "Measured sponge mass",
              },
            },
          },
        },
      },
    },
  };
  const { kind } = params;
  if (kind !== "cloth" && kind !== "sponge")
    return {
      type: "model",
      location: params.location,
      id: params.id ?? String(kind),
      name: String(kind),
      draw,
      parts: [],
      physics: { mass: { dimension: "mass" }, material: "fabric" },
    };
  const cloth: boolean = kind === "cloth";
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw,
    parts: [
      {
        id: kind,
        shape: { type: "box", width, height: thickness, depth: length },
        color: cloth ? "#4f86c6" : "#f2d24b",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: kind },
        grip: cloth ? "precision" : "power",
        aperture: thickness,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: kind,
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
        depth: length,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: cloth ? "fabric" : "foam",
    },
  };
}
