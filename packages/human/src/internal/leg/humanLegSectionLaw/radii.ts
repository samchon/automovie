import type { IAutoMovieHumanLegTube } from "@automovie/interface";
import { AutoMovieHumanPolarSection } from "../../../lofting/AutoMovieHumanPolarSection";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

export function radii(section: IAutoMovieHumanLegTube.ISection): number[] {
  return AutoMovieHumanLegSampling.PHASES.map((t: number): number =>
    AutoMovieHumanPolarSection.radius(section.points, [0, 0], t),
  );
}
