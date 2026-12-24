import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { CLEANING_BANDS } from "./CLEANING_BANDS";
import { CLEANING_FORMS } from "./CLEANING_FORMS";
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
              mass: authoredLimit("kg", "Measured sponge mass"),
            },
          },
        },
      },
    },
  };
  const { kind } = params;
  const form: AutoMovieArchetypeCleaning.IForm = {
    ...CLEANING_FORMS[kind],
    ...params.form,
  };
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
        color: form.color,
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
        symmetry: "none",
        at: { part: kind },
        grip: form.grip,
        aperture: thickness,
      },
      {
        id: "face",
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
      material: form.material,
    },
  };
}
