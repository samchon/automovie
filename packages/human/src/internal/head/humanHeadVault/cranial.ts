import type { IAutoMovieHumanHeadSection } from "@automovie/interface";
import { AutoMovieHumanHeadMath } from "../../../generation/AutoMovieHumanHeadMath";

import { gauge } from "./gauge";

export function cranial(
  section: IAutoMovieHumanHeadSection,
  ox: number,
  theta: number,
): number {
  const c: number = Math.cos(theta);
  const n: number = Math.sin(theta);
  const reach: number =
    2 * (Math.max(section.crown, section.front) - section.back) +
    2 * Math.max(section.width, section.face);
  return AutoMovieHumanHeadMath.outermost(
    (r: number): number => gauge(section, ox + r * c, r * n),
    reach,
  );
}
