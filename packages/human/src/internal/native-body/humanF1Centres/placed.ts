import type { IAutoMovieHumanF1Placing } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

export function placed(name: string): IAutoMovieHumanF1Placing.IPlaced {
  const found: IAutoMovieHumanF1Placing.IPlaced | undefined = AutoMovieHumanF1Placing.POINTS[name];
  if (found === undefined) throw new Error("f1 has no point " + name);
  return found;
}
