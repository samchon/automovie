import type { IAutoMovieHumanHeadSection } from "@automovie/interface";
import { AutoMovieHumanHeadMath } from "../../../generation/AutoMovieHumanHeadMath";

export function gauge(
  section: IAutoMovieHumanHeadSection,
  x: number,
  z: number,
): number {
  const front: boolean = x >= section.axis;
  const u: number =
    (x - section.axis) /
    Math.max(
      1e-6,
      front ? section.crown - section.axis : section.axis - section.back,
    );
  const narrow: number = front
    ? Math.max(0.2, 1 + section.taper * Math.min(1, u) ** 3)
    : 1;
  return AutoMovieHumanHeadMath.lame(
    u,
    z / (section.width * narrow),
    section.powerBack,
  );
}
