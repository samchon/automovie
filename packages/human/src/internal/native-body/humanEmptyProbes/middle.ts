import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";

import type { IProbe } from "./IProbe";
import { round } from "./round";

export function middle(
  name: string,
  family: IAutoMovieHumanConicLoft.IFamily,
): IProbe {
  const station: number = (family.knots[0]! + family.knots.at(-1)!) / 2;
  return {
    type: "placed",
    name,
    derivation: `the middle station ${round(station)} mm of the path of ${family.name}`,
    point: [
      ...AutoMovieHumanConicLoft.axis(family).at(station).origin,
    ] as AutoMovieVector3Tuple,
  };
}
