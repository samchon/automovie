import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { solidBlendBasis } from "./solidBlendBasis";
import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";

export function solidBlendJet(
  start: IAutoMovieBlendCrossJet,
  end: IAutoMovieBlendCrossJet,
  w: number,
): IAutoMovieBlendCrossJet {
  const h: number[][] = solidBlendBasis(w);
  function at(k: number): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.combine([
      [h[k]![0]!, start.point],
      [h[k]![1]!, start.first],
      [h[k]![2]!, start.second],
      [h[k]![3]!, end.second],
      [h[k]![4]!, end.first],
      [h[k]![5]!, end.point],
    ]);
  }
  return { point: at(0), first: at(1), second: at(2) };
}
