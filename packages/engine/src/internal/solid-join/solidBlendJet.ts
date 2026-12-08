import type {
  AutoMovieVector3Tuple,
  IAutoMovieBlendCrossJet,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { solidBlendBasis } from "./solidBlendBasis";

export function solidBlendJet(
  start: IAutoMovieBlendCrossJet,
  end: IAutoMovieBlendCrossJet,
  w: number,
): IAutoMovieBlendCrossJet {
  const h: number[][] = solidBlendBasis(w);
  function at(k: number): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.combine([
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
