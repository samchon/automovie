import type {
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMotionSampling } from "../../../motion/interpolation/AutoMovieCoreMotionSampling";
import { prepareMotionUnitRatio } from "./prepareMotionUnitRatio";

/** Compose only the positions of the minimum-jerk units. */
export function prepareMotionSuperposedMinimumJerkPosition(
  units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
): (origin: IAutoMovieVector3, t: number) => IAutoMovieVector3 {
  const prepared: readonly {
    displacement: IAutoMovieVector3;
    ratio: (t: number) => number;
  }[] = units.map(
    (
      unit: IAutoMovieSuperposeMinimumJerk.IUnit,
    ): { displacement: IAutoMovieVector3; ratio: (t: number) => number } => ({
      displacement: unit.displacement,
      ratio: prepareMotionUnitRatio(unit),
    }),
  );
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (origin: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
    const position: IAutoMovieVector3 = { ...origin };
    for (const { displacement, ratio } of prepared) {
      const s: number = share(ratio(t));
      position.x += displacement.x * s;
      position.y += displacement.y * s;
      position.z += displacement.z * s;
    }
    return position;
  };
}
