import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { POLEARM_BANDS } from "./POLEARM_BANDS";
import { POLEARM_LANCE_LENGTH } from "./POLEARM_LANCE_LENGTH";
import { POLEARM_MODELS } from "./POLEARM_MODELS";
import { POLEARM_UNITS } from "./POLEARM_UNITS";
import { declarePolearm } from "./declarePolearm";

type Dimension = AutoMovieArchetypePolearm.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a staff, a spear with a catalogued head or a lance. */
export function createPolearmArchetype(
  params: AutoMovieArchetypePolearm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePolearm.Affordance, Dimension> {
  const heads = POLEARM_MODELS.spear!;
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.length !== undefined) fixed.length = params.length;
  if (params.headLength !== undefined) fixed.headLength = params.headLength;
  if (params.headWidth !== undefined) fixed.headWidth = params.headWidth;
  if (params.headMass !== undefined) fixed.headMass = params.headMass;
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.mass !== undefined) fixed.mass = params.mass;

  return declarePolearm(params, {
    family: "polearm",
    units: POLEARM_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          staff: {
            limits: {
              length: positiveLimit("m", "Author-supplied staff length"),
              diameter: positiveLimit("m", "Author-supplied staff diameter"),
              mass: positiveLimit("kg", "Author-supplied staff mass"),
            },
          },
          spear: {
            bands: POLEARM_BANDS.spear,
            limits: {
              length: positiveLimit("m", "Author-supplied spear shaft length"),
              diameter: positiveLimit(
                "m",
                "Author-supplied spear shaft diameter",
              ),
            },
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "met1989" : undefined),
                options: {
                  met1989: { figures: heads.met1989 },
                  walesIron: { figures: heads.walesIron },
                },
              },
            },
          },
          lance: {
            bands: POLEARM_BANDS.lance,
            limits: {
              headLength: {
                minimum: 0,
                maximum: POLEARM_LANCE_LENGTH,
                open: "both",
                required: true,
                unit: "m",
                source: "Author-supplied lance head length",
              },
              headWidth: positiveLimit("m", "Author-supplied lance head width"),
              headMass: {
                minimum: 0,
                maximum: "mass",
                open: "both",
                required: true,
                unit: "kg",
                source: "Author-supplied lance head mass",
              },
              diameter: positiveLimit(
                "m",
                "Author-supplied lance shaft diameter",
              ),
            },
            laws: {
              length: {
                operator: "-",
                left: POLEARM_LANCE_LENGTH,
                right: { dimension: "headLength" },
              },
            },
          },
        },
      },
    },
  });
}
