import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { HUMAN_CAPTURE_KNIT } from "./HUMAN_CAPTURE_KNIT";

/**
 * Cut the chosen sports set to a person's own measures and fit it.
 *
 * @returns The fit, which follows the vertex order of the prepared skin.
 * @throws Error with the findings as its cause when the skin cannot be measured
 *   or the garments cannot be cut or worn.
 */
export function fitHumanUnderwear(
  skin: IAutoMovieHumanPreparedSkin,
  underwear: IAutoMovieHumanUnderwear,
): IAutoMovieGarmentStretchFit {
  const binding = AutoMovieHumanGarmentWearer.prepare(skin);
  if (!binding.success)
    throw new Error("Expected indexed wearer surface.", { cause: binding.errors });
  const taken = binding.value.measure();
  if (!taken.success)
    throw new Error(`Cannot measure the wearer: ${taken.errors.map(({ path, reason }) =>
      `${path}: ${reason}`).join(" ")}`, { cause: taken.errors });
  const { measures, waist } = taken.value;
  const fit = AutoMovieArchetypeUnderwear.preparePose(binding.value.neutral, {
    ...HUMAN_CAPTURE_KNIT,
    measures,
    support: { ...HUMAN_CAPTURE_KNIT.support, at: waist },
  }, underwear);
  if (!fit.success)
    throw new Error(`Cannot fit the sports set: ${fit.errors.map(({ axis, reason }) =>
      `${axis}: ${reason}`).join(" ")}`, { cause: fit.errors });
  return fit.value;
}
