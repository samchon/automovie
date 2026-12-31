import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeIcePatch } from "../../models/sport/field/AutoMovieArchetypeIcePatch";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

/**
 * A level slab of freshwater ice centred at the origin with its upper surface at `y = 0`.
 */
export function declareIcePatchPart(
  input: AutoMovieArchetypeIcePatch.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? 2;
  const length: Measure = input.length ?? 4;
  const thickness: Measure = input.thickness ?? 0.05;
  const colors = { ...SPORT_COLORS.icePatch, ...input.colors };

  return declareStandingBodies({
    base: "patch",
    bodies: {
      patch: {
        solids: {
          ice: {
            material: "ice",
            color: colors.ice,
            weight:
              input.massKg === undefined
                ? { type: "density", kgPerM3: MATERIAL_DENSITIES.ice }
                : { type: "measured", kg: input.massKg },
            shape: { type: "box", width, height: thickness, depth: length },
            at: [0, MEASURE.times(-0.5, thickness), 0],
            drawing: APPARATUS_DRESSES.sheetY,
          },
        },
        sites: {
          top: {
            at: [0, 0, 0],
            surface: { type: "rectangle", width, depth: length },
          },
        },
      },
    },
  });
}
