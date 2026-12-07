import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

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
