import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { KERB_BANDS } from "./KERB_BANDS";
import { KERB_BODY } from "./KERB_BODY";
import { KERB_UNITS } from "./KERB_UNITS";

/** Declare a road kerb or a free-standing step. */
export function createKerb(
  params: AutoMovieArchetypeKerb.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKerb.Affordance,
  AutoMovieArchetypeKerb.Dimension
> {
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const { kind } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: {
      family: "kerb",
      units: KERB_UNITS,
      seed,
      fixed: params,
      choices: {
        kind: {
          value: kind,
          options: {
            kerb: { bands: KERB_BANDS.kerb },
            step: {
              bands: KERB_BANDS.step,
              limits: {
                length: { unit: "m", required: true, minimum: 0, open: "minimum", maximum: null, source: "Authored tread width" },
                mass: { unit: "kg", required: true, minimum: 0, open: "minimum", maximum: null, source: "Weighed step" },
              },
            },
          },
        },
      },
    },
    parts: [
      {
        id: kind,
        color: kind === "kerb" ? "#9a9a96" : "#b8b2a7",
        shape: { type: "box", width: length, height: kind === "kerb" ? KERB_BODY : height, depth },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: kind, align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: kind, align: { y: "max" } },
        width: length,
        depth,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: kind, align: { y: "max", z: "max" } },
        length,
      },
    ],
    physics: { mass, material: "concrete" },
  };
}
