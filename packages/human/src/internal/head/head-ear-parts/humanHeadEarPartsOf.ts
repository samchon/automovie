import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadEarFrameOf } from "../head-ear-frame/humanHeadEarFrameOf";
import { buildHumanMeasuredAuricle } from "./buildHumanMeasuredAuricle";

/** Each side owns one continuous auricular sheet and one scalp port. */
export function humanHeadEarPartsOf(
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  tops?: IAutoMovieHumanPair<number>,
  _attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  return (["left", "right"] as const).map((side) =>
    buildHumanMeasuredAuricle(
      plan,
      mass,
      humanHeadEarFrameOf(
        plan,
        mass,
        side === "left" ? 1 : -1,
        ears[side],
        tops?.[side],
      ),
    ),
  );
}
