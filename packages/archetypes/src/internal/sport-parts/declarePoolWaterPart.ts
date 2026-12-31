import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePoolWater } from "../../models/sport/field/AutoMovieArchetypePoolWater";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";

type Measure = IStandingBodies.Measure;

const SURFACE_THICKNESS: number = 0.002;

/**
 * A rectangular pool water surface at `y = 0` with `+Y` up.
 */
export function declarePoolWaterPart(
  input: AutoMovieArchetypePoolWater.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? 10;
  const length: Measure = input.length ?? 25;
  const colors = { ...COURT_COLORS.poolWater, ...input.colors };

  return declareStandingBodies({
    base: "water",
    bodies: {
      water: {
        solids: {
          surface: {
            material: "water",
            color: colors.water,
            roughness: 0.42,
            weight: { type: "drawing" },
            shape: { type: "box", width, height: SURFACE_THICKNESS, depth: length },
            at: [0, MEASURE.times(-0.5, SURFACE_THICKNESS), 0],
            drawing: APPARATUS_DRESSES.sheetY,
          },
        },
        sites: {
          water: {
            at: [0, 0, 0],
            surface: { type: "rectangle", width, depth: length },
          },
        },
      },
    },
  });
}
