import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { HAND_FAN_BUILDS } from "./HAND_FAN_BUILDS";
import { fanBladeForm } from "./fanBladeForm";

type Dimension = AutoMovieArchetypeHandFan.Dimension;

/** The blades of a brisé fan with their edges eased and their sticks pierced. */
export function drawFanBlades(
  { build }: AutoMovieArchetypeHandFan.IFoldingParams,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const form = fanBladeForm<Dimension>(
    {
      radius: quantity("radius"),
      stick: quantity("stickLength"),
      foot: scaled(0.5, quantity("ribWidth")),
      tip: scaled(0.5, quantity("leafWidth")),
      thickness: quantity("thickness"),
    },
    { ...HAND_FAN_BUILDS.folding, ...build },
  );
  return ["rib0", "rib", "rib{blade.last}"].map(
    (part) => ({ part, form }),
  );
}
