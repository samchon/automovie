import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

import { REFERENCE } from "./REFERENCE";
import { point } from "./point";

export function points(name: string, at: IAutoMovieHumanF1Placement.IFrames = REFERENCE): AutoMovieVector3Tuple[] {
  const out: AutoMovieVector3Tuple[] = [];
  while (AutoMovieHumanF1Placing.POINTS[name + "." + out.length] !== undefined)
    out.push(point(name + "." + out.length, at));
  if (out.length === 0) throw new Error("f1 has no polyline " + name);
  return out;
}
