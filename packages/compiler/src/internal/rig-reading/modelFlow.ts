import type { IAutoMovieRigLink } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import { soleSphere } from "./soleSphere";

/**
 * Give a body that is one sphere the push of a fluid that the model measured.
 *
 * The model states the coefficient over an area of its own, and a link counts it over the
 * area that its solid shows to the stream: `c · A / (π r²)`. A sphere shows the same area
 * from every side. Any other form shows another one at each attitude, and one measured
 * number does not say at which it was taken.
 */
export function modelFlow(
  { drag }: Pick<IModelSource, "drag">,
  links: readonly IAutoMovieRigLink[],
): readonly IAutoMovieRigLink[] {
  const radius: number | null = soleSphere(links);
  if (drag === null || radius === null) return links;
  const round: number = (drag.coefficient * drag.area) / (Math.PI * radius ** 2);
  return links.map((link): IAutoMovieRigLink => link.solids.length === 0 ? link : { ...link, flow: { face: 0, round } });
}
