import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

/** The shaped handles of the kitchen utensils that are held at one end. */
export function detailKitchenUtensil(kind: AutoMovieArchetypeKitchenUtensil.Kind): Drawings {
  if (kind !== "peeler" && kind !== "spatula" && kind !== "whisk") return [];
  const quantityOf = quantity<Dimension>;
  const length = quantityOf("handleLength");
  if (kind === "spatula") {
    const thickness = quantityOf("handleThickness");
    const dome = scaled(0.5, thickness);
    // Broad and flat at its butt and under the palm, slender behind the ferrule.
    return [handle(carvedForm("y", [
      [0, 0.2, 0.36], [0.012, 0.56, 0.7], [0.04, 0.88, 0.92, 2.6], [0.09, 1, 1, 3], [0.3, 0.9, 0.86, 3], [0.55, 1, 1, 3],
      [0.8, 0.84, 0.76, 2.6], [0.9, 0.8, 0.64, 2.3], [0.905, 0.9, 0.7], [0.995, 0.9, 0.62], [1, 0.8, 0.54],
    ]), quantityOf("handleWidth"), sum(length, dome), thickness, scaled(-0.5, dome))];
  }
  const diameter = quantityOf("handleDiameter");
  if (kind === "peeler") {
    const [butt, head] = [scaled(0.5, diameter), quantityOf("endLength")];
    // A round butt, a full middle and a flat rest for the thumb before the arms.
    return [handle(carvedForm("y", [
      [0, 0.1, 0.1], [0.015, 0.44, 0.44], [0.05, 0.78, 0.78], [0.1, 0.94, 0.94], [0.2, 1, 1], [0.55, 1, 1],
      [0.72, 0.74, 0.96, 2.4], [0.84, 0.7, 0.96, 2.6], [0.94, 0.72, 0.84, 2.4], [0.985, 0.56, 0.64], [1, 0.4, 0.46],
    ]), diameter, sum(length, sum(butt, head)), diameter, scaled(0.5, sum(head, scaled(-1, butt))))];
  }
  // Slim between the fingers, and a collar that closes round the wires.
  return [handle(turnedForm([
    [0, 0], [0.5, 0, 0.13], [0.87, 0, 0.5], [1, 0, 1], [1, 0.32], [0.86, 0.5], [0.84, 0.62], [0.96, 0.78], [1, 0.84],
    [1, 0.87], [0.9, 0.88], [0.9, 0.9], [0.98, 0.91], [0.98, 1, -0.4], [0.8, 1, -0.06], [0.74, 1], [0, 1],
  ]), diameter, sum(length, diameter), diameter, 0)];
}

/** A form for the handle by its sizes across, along and through, and how far its middle lies off its two places. */
function handle(
  dress: IDetailForm.Dress,
  x: IDetailForm.Length<Dimension>,
  y: IDetailForm.Length<Dimension>,
  z: IDetailForm.Length<Dimension>,
  middle: IDetailForm.Length<Dimension>,
): Drawings[number] {
  return { part: "handle", form: dress<Dimension>({ size: { x, y, z }, middle }) };
}
