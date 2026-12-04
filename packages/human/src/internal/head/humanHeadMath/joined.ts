import type { IAutoMovieHumanHeadJet } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

export function joined(
  lo: IAutoMovieHumanHeadJet,
  hi: IAutoMovieHumanHeadJet,
  a: number,
  b: number,
  y: number,
): number {
  return AutoMovieHumanSeam.quintic(
    [[lo.value], [lo.slope], [lo.curvature]],
    [[hi.value], [hi.slope], [hi.curvature]],
    b - a,
    (y - a) / (b - a),
  )[0]!;
}
