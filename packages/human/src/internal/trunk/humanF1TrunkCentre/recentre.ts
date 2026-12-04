import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicRecentre } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicRecentre } from "../../../generation/AutoMovieHumanConicRecentre";
import { AutoMovieHumanF1Trunk } from "../../native-body/AutoMovieHumanF1Trunk";
import type { AutoMovieHumanF1TrunkCentre } from "../../../generation/AutoMovieHumanF1TrunkCentre";

import { line } from "./line";

type IRecentred = AutoMovieHumanF1TrunkCentre.IRecentred;

export function recentre(family: IAutoMovieHumanConicLoft.IFamily = AutoMovieHumanF1Trunk, origin: IAutoMovieHumanConicRecentre.ILine = line(
  family,
)): IRecentred {
  return {
    line: origin,
    knots: family.knots,
    layout: family.layout,
    values: AutoMovieHumanConicRecentre.shift(family, origin),
    axis: AutoMovieHumanConicRecentre.axis(
      AutoMovieHumanConicLoft.axis(family),
      family.knots,
      origin,
    ),
  };
}
