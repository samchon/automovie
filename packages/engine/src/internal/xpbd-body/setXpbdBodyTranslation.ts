import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Move the frame origin and its previous centre together. */
export function setXpbdBodyTranslation(
  body: AutoMovieEngineXpbdBody,
  position: IAutoMovieVector3,
): void {
  body.place(position, body.orientation);
  body.previousCenter = { ...body.center };
}
