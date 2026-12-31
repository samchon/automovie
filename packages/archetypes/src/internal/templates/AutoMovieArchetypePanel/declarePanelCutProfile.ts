import type { IAutoMoviePartOpening } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../../templates/architecture/AutoMovieArchetypePanel";

/** Private rectangular cut declaration passed unchanged to the wall opening compiler. */
export function declarePanelCutProfile(
  width: AutoMovieArchetypePanel.Measure,
  height: AutoMovieArchetypePanel.Measure,
  sill?: AutoMovieArchetypePanel.Measure,
): IAutoMoviePartOpening["cut"] {
  return {
    type: "rectangle",
    width,
    height,
    ...(sill === undefined ? {} : { sill }),
  };
}
