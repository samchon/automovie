import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdArticulationState } from "./readXpbdArticulationState";

export function singletonXpbdArticulationImpulse(
  body: AutoMovieEngineXpbdBody,
): AutoMovieEngineXpbdArticulation.ITree {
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
