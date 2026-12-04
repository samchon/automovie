import type { IAutoMovieArcLengthJet, IAutoMovieHumanSeam } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

export function reflect(jet: IAutoMovieArcLengthJet): IAutoMovieArcLengthJet {
  const mirrored: IAutoMovieHumanSeam.ISurfaceJet =
    AutoMovieHumanSeam.reflect(
      {
        point: jet.point,
        along: jet.tangent,
        alongSecond: jet.curvature,
        across: [0, 0],
        acrossSecond: [0, 0],
        twist: [0, 0],
      },
      1,
    );

  return {
    point: mirrored.point,
    tangent: mirrored.along,
    curvature: mirrored.alongSecond,
  };
}
