import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units shared by the dog's dimension bands and catalogue figures. */
export const DOG_RECIPE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeQuadrupedBody.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  withersHeight: "m",
  girth: "m",
  mass: "kg",
  tempo: "",
};
