import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { archForm } from "../detail-forms/archForm";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeCrutch.Dimension;

/** The lower leg that slides in the upper tube under its collar, and the flat band of the cuff. */
const TELESCOPE = turnedForm([
  [0.84, 0], [0.84, 0.3], [1.12, 0.3], [1.2, 0.302], [1.2, 0.33], [1.12, 0.332], [1, 0.332], [1, 1],
]);

/** The parts of a forearm crutch that are more than one straight cell. */
export function drawCrutch(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const across = scaled<Dimension>(2, quantity("shaft"));
  const wire = quantity<Dimension>("cuffSection");
  const radius = sum<Dimension>(scaled(0.5, quantity("cuffDiameter")), wire);
  const band = (at: number, wide: number) => ({ at, out: scaled(0.35, wire), wide: scaled(wide, wire) });
  return [
    {
      part: "shaft",
      form: TELESCOPE<Dimension>({
        size: { x: across, y: difference(quantity("height"), quantity("baseHeight")), z: across },
      }),
    },
    {
      part: "cuff",
      form: archForm<Dimension>(
        { radii: { x: radius, y: radius }, from: 180, to: 360 },
        [band(0, 1), band(0.06, 1.8), band(0.25, 2.6), band(0.5, 2.8), band(0.75, 2.6), band(0.94, 1.8), band(1, 1)],
        6,
      ),
    },
  ];
}
