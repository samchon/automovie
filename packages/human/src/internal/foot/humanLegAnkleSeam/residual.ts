import type { IAutoMovieHumanLegAnkleSeam } from "@automovie/interface";
import { AutoMovieHumanPolarSection } from "../../../lofting/AutoMovieHumanPolarSection";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

export function residual(
  ring: IAutoMovieHumanLegAnkleSeam.ResidualRing,
  centre: IAutoMovieHumanLegAnkleSeam.ResidualCentre,
  radii: readonly number[],
): number[] {
  return AutoMovieHumanLegSampling.PHASES.map(
    (t: number, j: number): number =>
      AutoMovieHumanPolarSection.radius(ring, centre, t) - radii[j]!,
  );
}
