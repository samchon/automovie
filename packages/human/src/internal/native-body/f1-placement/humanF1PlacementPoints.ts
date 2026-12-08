import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import { HUMAN_F1_PLACING_POINTS } from "../f1-placing/HUMAN_F1_PLACING_POINTS";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";
import { humanF1PlacementPoint } from "./humanF1PlacementPoint";

/** A stored polyline in the figure's frame: the points `<name>.0`, `<name>.1` and so on. */
export function humanF1PlacementPoints(name: string, at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE): AutoMovieVector3Tuple[] {
  const out: AutoMovieVector3Tuple[] = [];
  while (HUMAN_F1_PLACING_POINTS[name + "." + out.length] !== undefined)
    out.push(humanF1PlacementPoint(name + "." + out.length, at));
  if (out.length === 0) throw new Error("f1 has no polyline " + name);
  return out;
}
