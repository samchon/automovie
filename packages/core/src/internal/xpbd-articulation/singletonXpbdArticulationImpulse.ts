import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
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
