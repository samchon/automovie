import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieDressing,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { poseGarmentWearer } from "../../../internal/garment-wearer/poseGarmentWearer";
import { HUMAN_CAPTURE_KNIT } from "./HUMAN_CAPTURE_KNIT";

/** Keep the prepared skin's draw order and material selection on the one-shot declaration. */
export function declareHumanUnderwear(
  skin: IAutoMovieHumanPreparedSkin,
  underwear: IAutoMovieHumanUnderwear,
  stance?: readonly IAutoMovieRigPose.IValue[],
  fit?: AutoMovieArchetypeUnderwear.IParams["fit"],
): IAutoMovieDressing {
  const binding: ReturnType<typeof AutoMovieHumanGarmentWearer.prepare> = AutoMovieHumanGarmentWearer.prepare(skin);
  if (!binding.success)
    throw new Error("Expected indexed wearer surface.", { cause: binding.errors });
  const { neutral } = binding.value;
  const vertices: number[] = [];
  if (neutral.accepts) {
    for (let vertex = 0; vertex < neutral.positions.length / 3; ++vertex)
      if (neutral.accepts(vertex)) vertices.push(vertex);
    if (!vertices.length) throw new Error("Missing garment surface.");
  }
  const taken: ReturnType<typeof binding.value.measure> = binding.value.measure();
  if (!taken.success)
    throw new Error(`Cannot measure the wearer: ${taken.errors.map(({ path, reason }) =>
      `${path}: ${reason}`).join(" ")}`, { cause: taken.errors });
  const { measures, waist }: AutoMovieHumanGarmentWearer.IMeasurement = taken.value;
  const set: AutoMovieArchetypeUnderwear.ISet = AutoMovieArchetypeUnderwear.draft(undefined, {
    ...HUMAN_CAPTURE_KNIT, fit,
    ...(fit === "close" && {
      // Wrap the top alone. A shared waistband cannot follow two leg rings.
      rings: { trunk: "trunk" },
      cut: {
        // Keep the close cut's armhole depth. Only widths take the jersey reduction.
        bra: { chest: 0.94, waist: 0.94, shoulder: 0.94 },
        boxerBriefs: { hips: 0.94, leg: 0.95, height: 0.94 },
      },
    }),
    // The skin's measures have no level of the underbust.
    measures: { ...measures, waistToUnderbust: "block" },
    support: { ...HUMAN_CAPTURE_KNIT.support, at: waist },
  }, underwear);
  const posed = stance?.length ? poseGarmentWearer(skin, stance, binding) : undefined;
  if (posed && !posed.success)
    throw new Error("Invalid fitting stance.", { cause: posed.errors });
  const { accepts, ...surface } = posed?.value ?? binding.value.neutral;
  return {
    type: "dressing", id: "underwear",
    // Keep the bearing surface within a quarter of the jersey thickness.
    ...(fit === "close" && { deviation: HUMAN_CAPTURE_KNIT.support.fabric.thickness / 4 }),
    wearer: { type: "surface", ...surface, sections: { waist }, ...(accepts ? { vertices } : {}) },
    ...set,
  };
}
