import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/AutoMovieCoreXpbdBody";
import { readXpbdArticulationState } from "./readXpbdArticulationState";

export function singletonXpbdArticulationImpulse(
  body: AutoMovieCoreXpbdBody,
): AutoMovieCoreXpbdArticulation.ITree {
  const origin: IAutoMovieVector3 = body.center;
  const places: (number | undefined)[] = [];
  places[body.handle] = 0;
  return {
    origin,
    free: body.dynamic,
    states: [readXpbdArticulationState(body, origin)],
    edges: [],
    places,
  };
}
