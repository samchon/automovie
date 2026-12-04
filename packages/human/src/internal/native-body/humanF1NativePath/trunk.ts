import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1Placement, IAutoMovieViewAxis } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanF1TrunkLength } from "../../../generation/AutoMovieHumanF1TrunkLength";
import { AutoMovieHumanMaterialPath } from "../../../generation/AutoMovieHumanMaterialPath";

export function trunk(placed: IAutoMovieHumanConicLoft.IFamily, frames: IAutoMovieHumanF1Placement.IFrames): IAutoMovieViewAxis.IAxis {
  return AutoMovieHumanMaterialPath.create(
    AutoMovieHumanConicLoft.axis(placed),
    AutoMovieHumanF1TrunkLength.map(
      frames,
      placed.centres[1]! as [number, number, number],
    ),
  );
}
