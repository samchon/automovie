import type { IAutoMovieHumanArmPrior, IAutoMovieHumanHandMeasures } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import "../../../generation/AutoMovieHumanHandEvents";
import "../../../generation/AutoMovieHumanHandSide";

export function expected(
  stature: number,
  tape: number,
  scale: number,
): IAutoMovieHumanHandMeasures {
  function line(w: readonly number[]): number {
    return (w[0]! + w[1]! * stature + w[2]! * tape) * scale;
  }
  const prior: IAutoMovieHumanArmPrior.IExpected =
    AutoMovieHumanArmPrior.PRIOR.expected;

  return {
    length: line(prior.length),
    palm: line(prior.palm),
    breadth: line(prior.breadth),
    thumb: line(prior.thumb),
  };
}
