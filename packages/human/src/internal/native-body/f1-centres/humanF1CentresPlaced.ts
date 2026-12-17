import type { IAutoMovieHumanF1Placing } from "../f1-contracts/IAutoMovieHumanF1Placing";
import { HUMAN_F1_PLACING_POINTS } from "../f1-placing/HUMAN_F1_PLACING_POINTS";

/** F1's placed point of `name`; throws when F1 has none. */
export function humanF1CentresPlaced(
  name: string,
): IAutoMovieHumanF1Placing.IPlaced {
  const found: IAutoMovieHumanF1Placing.IPlaced | undefined = HUMAN_F1_PLACING_POINTS[name];
  if (found === undefined) throw new Error("f1 has no point " + name);
  return found;
}
