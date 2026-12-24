import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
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
  const cloth = statedOrPublished<AutoMovieArchetypeCleaning.Dimension>(
    CLEANING_BANDS.cloth,
    CLEANING_UNITS,
    params,
  );
  const sponge = statedOrPublished<AutoMovieArchetypeCleaning.Dimension>(
    CLEANING_BANDS.sponge,
    CLEANING_UNITS,
    params,
  );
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
          cloth,
          sponge: {
            bands: sponge.bands,
            limits: {
              ...sponge.limits,
              mass: authoredLimit("kg", "Measured sponge mass"),
            },
          },
        },
      },
    },
  };
  const { kind } = params;
  const folded: boolean = kind === "cloth";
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
        color: folded ? "#4f86c6" : "#f2d24b",
        ...(params.kind === "cloth"
          ? sheetOf(params.sheet, "z", ["grip"])
          : params.squeeze === undefined
            ? {}
            : { yields: params.squeeze }),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: kind },
        grip: folded ? "precision" : "power",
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
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: folded ? "fabric" : "foam",
    },
  };
}
