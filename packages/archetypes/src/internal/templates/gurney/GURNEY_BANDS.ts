import type { AutoMovieArchetypeGurney } from "../../../templates/furniture/AutoMovieArchetypeGurney";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { GURNEY_INCH } from "./GURNEY_INCH";
import { GURNEY_PRIME_SOURCE } from "./GURNEY_PRIME_SOURCE";

export const GURNEY_BANDS: Readonly<Partial<Record<AutoMovieArchetypeGurney.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 26 * GURNEY_INCH, { ...GURNEY_PRIME_SOURCE, reads: "the patient surface" }),
  length: AutoMovieArchetypeDraw.value("m", 75.25 * GURNEY_INCH, { ...GURNEY_PRIME_SOURCE, reads: "the patient surface" }),
  overallLength: AutoMovieArchetypeDraw.value("m", 85 * GURNEY_INCH, GURNEY_PRIME_SOURCE),
  overallWidth: AutoMovieArchetypeDraw.value("m", 26 * GURNEY_INCH, { ...GURNEY_PRIME_SOURCE, reads: "with the siderails down" }),
  litter: AutoMovieArchetypeDraw.band("m", 0.527, 0.864, { ...GURNEY_PRIME_SOURCE, reads: "the height range" }),
  thickness: AutoMovieArchetypeDraw.value("m", 0.14, GURNEY_PRIME_SOURCE),
};
