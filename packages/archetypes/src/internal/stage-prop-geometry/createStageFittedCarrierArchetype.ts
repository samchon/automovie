import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { STAGE_BLADE_LENGTH } from "./STAGE_BLADE_LENGTH";
import { STAGE_BLADE_LENGTHS } from "./STAGE_BLADE_LENGTHS";
import { declareStageFittedCarrier } from "./declareStageFittedCarrier";

/** Draw and compile a carrier for the padded two-handed sword of one length. */
export function createStageFittedCarrierArchetype(
  params: AutoMovieArchetypeStageFittedCarrier.IParams = {},
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageFittedCarrier.Affordance,
  AutoMovieArchetypeStageFittedCarrier.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageFittedCarrier.Dimension>(
      {
        family: "stageFittedCarrier",
        units: { display: "m", length: "m", opening: "m" },
        fixed: { display: params.display ?? STAGE_BLADE_LENGTHS.longsword },
        bands: { display: STAGE_BLADE_LENGTH },
      },
    );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageFittedCarrier(dimensions.value, params.id),
  );
}
