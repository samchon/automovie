import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { quantity } from "../authored-measures/quantity";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeTorch.Dimension;

/** The head that widens from the barrel to its bezel, with the lens sunk in it. */
const HEAD = turnedForm([
  [0.76, 0], [0.8, 0.02], [0.82, 0.2], [0.94, 0.46], [0.97, 0.56], [0.95, 0.6], [1, 0.62], [1, 0.96], [0.97, 1],
  [0.9, 1], [0.88, 0.92], [0, 0.92],
]);

/** A flashlight's head, which stands on the barrel and ends at the light's length. */
export function drawTorchHead(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const across = quantity<Dimension>("headDiameter");
  return [{ part: "head", form: HEAD<Dimension>({ size: { x: across, y: quantity("headLength"), z: across } }) }];
}
