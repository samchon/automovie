import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { turnXpbdBody } from "./turnXpbdBody";

/** Move the centre and turn a dynamic body by a small displacement. */
export function displaceXpbdBody(
  body: AutoMovieEngineXpbdBody,
  linear: IAutoMovieVector3,
  angular: IAutoMovieVector3,
): void {
  if (!body.dynamic) return;
  body.center = addVector3(body.center, linear);
  turnXpbdBody(body, angular, 1);
}
