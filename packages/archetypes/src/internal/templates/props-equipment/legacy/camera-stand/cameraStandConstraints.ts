import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCameraStand } from "../../../../../templates/props/AutoMovieArchetypeCameraStand";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The sleeve, switch and leg pivots must fit the same way on a stand carried by another part. */
export function cameraStandConstraints(
  build: AutoMovieArchetypeCameraStand.IBuild,
): readonly IAutoMovieModelConstraint<AutoMovieArchetypeCameraStand.Dimension>[] {
  return [
    {
      terms: {
        columnHeight: 1,
        overlap: -2,
        switchDiameter: scaled<never>(-1, sum<never>(build.knobBelow, 0.5)),
        hubHeight: -1,
        legDiameter: -0.5,
      },
      minimum: 0,
      reason: "The sleeve has room above the hub for its grip and switch.",
    },
    {
      terms: { overlap: 1, columnTravel: -1 },
      minimum: 0,
      reason: "The raised column stays in its sleeve.",
    },
    {
      terms: { switchDiameter: build.knob, switchTravel: -1 },
      minimum: 0,
      reason: "The pressed switch stays proud of the sleeve.",
    },
    {
      terms: { spread: 0.5, columnDiameter: scaled<never>(-1, build.leg.pivot) },
      minimum: 0,
      reason: "The feet stand further out than the legs' pivots.",
    },
  ];
}
