import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { turnXpbdBody } from "./turnXpbdBody";

/** Move the centre and turn a dynamic body by a small displacement. */
export function displaceXpbdBody(
  body: AutoMovieEngineXpbdBody,
  linear: IAutoMovieVector3,
  angular: IAutoMovieVector3,
): void {
  if (!body.dynamic) return;
  body.center = AutoMovieEngineVector3.add(body.center, linear);
  turnXpbdBody(body, angular, 1);
}
