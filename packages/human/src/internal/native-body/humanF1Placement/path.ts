import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

import { REFERENCE } from "./REFERENCE";
import { point } from "./point";

export function path(family: string, at: IAutoMovieHumanF1Placement.IFrames = REFERENCE, locals?: IAutoMovieHumanF1Placement.ILocals): AutoMovieVector3Tuple[] {
  const names: string[] | undefined = AutoMovieHumanF1Placing.PATHS[family];
  if (names === undefined) throw new Error("f1 has no path for " + family);
  return names.map((name: string): AutoMovieVector3Tuple =>
    point(name, at, locals),
  );
}
