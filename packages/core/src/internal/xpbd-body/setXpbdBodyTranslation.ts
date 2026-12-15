import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Move the frame origin and its previous centre together. */
export function setXpbdBodyTranslation(
  body: AutoMovieCoreXpbdBody,
  position: IAutoMovieVector3,
): void {
  body.place(position, body.orientation);
  body.previousCenter = { ...body.center };
}
