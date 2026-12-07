import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";
import { humanF1PlacementPoint } from "./humanF1PlacementPoint";

/** A family's path in the figure's frame: the centres `AutoMovieHumanF1Placing.PATHS` names for it, at the person's coordinates when `locals` is given. */
export function humanF1PlacementPath(family: string, at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE, locals?: IAutoMovieHumanF1Placement.ILocals): AutoMovieVector3Tuple[] {
  const names: string[] | undefined = HUMAN_F1_PLACING_PATHS[family];
  if (names === undefined) throw new Error("f1 has no path for " + family);
  return names.map((name: string): AutoMovieVector3Tuple =>
    humanF1PlacementPoint(name, at, locals),
  );
}
