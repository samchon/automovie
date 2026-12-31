import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSleeve } from "../../../../templates/gym/AutoMovieArchetypeSleeve";
import { MEASURE } from "../authored-measures/MEASURE";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { placedPort } from "../part-templates/placedPort";
import { roundRod } from "../part-templates/roundRod";
import { sleeveFit } from "./sleeveFit";

/**
 * A round plate from its back face at `base` along its axis `+Y` to `next`, where the sleeve
 * comes out of it again for the plate after it.
 */
export function declareSleevePlatePart(
  params: AutoMovieArchetypeSleeve.IPlateParams,
): IAutoMoviePartLeaf {
  const { outerDiameter, boreDiameter, thickness } = params;
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, outerDiameter);
  const bore: IStandingBodies.Measure = MEASURE.times(0.5, boreDiameter);
  const next = placedPort({
    at: [0, thickness, 0],
    fit: sleeveFit(params.sleeveDiameter ?? 0.05, params),
  });
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: roundRod(thickness, radius, radius, bore),
      material: params.material ?? "iron",
      color: params.color ?? LOAD_COLORS.barbell.discs,
      roughness: STOCK_ROUGHNESS,
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      base: placedPort({ accepts: "base", fit: sleeveFit(boreDiameter, params) }),
      next,
    },
    sites: {
      next: { frame: next.frame, surface: { type: "round", radius: bore } },
      grip: {
        frame: { xyz: [0, MEASURE.times(0.5, thickness), 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "round", radius, thickness },
        holds: { turnY: { type: "open" } },
      },
    },
    drawing: params.drawing ?? APPARATUS_DRESSES.loadPlate,
  });
}
