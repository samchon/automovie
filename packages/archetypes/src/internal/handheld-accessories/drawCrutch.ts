import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { archForm } from "../detail-forms/archForm";

type Dimension = AutoMovieArchetypeCrutch.Dimension;

/** The flat band of a forearm crutch's cuff. */
export function drawCrutch(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const wire = quantity<Dimension>("cuffSection");
  const radius = sum<Dimension>(scaled(0.5, quantity("cuffDiameter")), wire);
  const band = (at: number, wide: number) => ({ at, out: scaled(0.35, wire), wide: scaled(wide, wire) });
  return [{
    part: "cuff",
    form: archForm<Dimension>(
      { radii: { x: radius, y: radius }, from: 180, to: 360 },
      [band(0, 1), band(0.06, 1.8), band(0.25, 2.6), band(0.5, 2.8), band(0.75, 2.6), band(0.94, 1.8), band(1, 1)],
      6,
    ),
  }];
}
