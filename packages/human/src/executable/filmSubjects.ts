import { type AutoMovieRenderDrawSubjects, AutoMovieRenderFilm } from "@automovie/render";

import { createHumanFilm } from "./film/createHumanFilm";

/**
 * A clothed person who speaks and smiles while the camera comes closer, played
 * through the film path, for `automovie capture --module src/executable/filmSubjects.ts`
 * and the inspector.
 *
 * `greeting@polygon` draws the polygon man and `greeting@skin` the prepared skin. Both
 * take every pose, face and garment from one compiled performance, whose trousers are
 * drawn by the coarsest mesh that the picture admits. Mark `slice/**` or
 * `slice-crossing` to see the cuts at the hips and the thighs.
 */
export const subjects: AutoMovieRenderDrawSubjects = AutoMovieRenderFilm.subjects({
  "greeting@polygon": createHumanFilm("polygon"),
  "greeting@skin": createHumanFilm("skin"),
});
