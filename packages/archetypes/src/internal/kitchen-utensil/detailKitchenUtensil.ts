import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The shaped handles of the kitchen utensils that are held at one end. */
const HANDLES: Partial<Record<AutoMovieArchetypeKitchenUtensil.Kind, IDetailForm.Dress>> = {
  // Broad and flat at its butt and under the palm, slender behind the ferrule.
  spatula: carvedForm("y", [
    [0, 0.2, 0.36], [0.012, 0.56, 0.7], [0.04, 0.88, 0.92, 2.6], [0.09, 1, 1, 3], [0.3, 0.9, 0.86, 3], [0.55, 1, 1, 3],
    [0.8, 0.84, 0.76, 2.6], [0.9, 0.8, 0.64, 2.3], [0.905, 0.9, 0.7], [0.995, 0.9, 0.62], [1, 0.8, 0.54],
  ]),
  // A round butt, a full middle and a flat rest for the thumb before the arms.
  peeler: carvedForm("y", [
    [0, 0.1, 0.1], [0.015, 0.44, 0.44], [0.05, 0.78, 0.78], [0.1, 0.94, 0.94], [0.2, 1, 1], [0.55, 1, 1],
    [0.72, 0.74, 0.96, 2.4], [0.84, 0.7, 0.96, 2.6], [0.94, 0.72, 0.84, 2.4], [0.985, 0.56, 0.64], [1, 0.4, 0.46],
  ]),
  // Slim between the fingers, and a collar that closes round the wires.
  whisk: turnedForm([
    [0, 0], [0.5, 0, 0.13], [0.87, 0, 0.5], [1, 0, 1], [1, 0.32], [0.86, 0.5], [0.84, 0.62], [0.96, 0.78], [1, 0.84],
    [1, 0.87], [0.9, 0.88], [0.9, 0.9], [0.98, 0.91], [0.98, 1, -0.4], [0.8, 1, -0.06], [0.74, 1], [0, 1],
  ]),
};

/** The handle of a kitchen utensil that has a shaped one. */
export function detailKitchenUtensil(
  kind: AutoMovieArchetypeKitchenUtensil.Kind,
): AutoMovieArchetypeDetail.ISelection<AutoMovieArchetypeKitchenUtensil.Dimension>["drawings"] {
  const form = HANDLES[kind];
  return form ? [{ part: "handle", form }] : [];
}
