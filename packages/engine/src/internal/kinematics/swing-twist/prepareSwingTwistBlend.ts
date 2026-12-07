import type {
  IAutoMovieJointConstraint,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistChartPosition,
} from "@automovie/interface";

import { prepareSwingTwistChart } from "./prepareSwingTwistChart";
import { prepareSwingTwistPlaced } from "./prepareSwingTwistPlaced";

export function prepareSwingTwistBlend(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMoviePreparedJointRotationFrame,
): (
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
) => (weight: number) => IAutoMovieQuaternion {
  const chart: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistChartPosition = prepareSwingTwistChart(
    constraint,
    joint,
  );
  const placed: (
    place: IAutoMovieSwingTwistChartPosition,
  ) => IAutoMovieQuaternion = prepareSwingTwistPlaced(joint);
  return (
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): ((weight: number) => IAutoMovieQuaternion) => {
    const from: IAutoMovieSwingTwistChartPosition = chart(a);
    const to: IAutoMovieSwingTwistChartPosition = chart(b);
    return (weight: number): IAutoMovieQuaternion =>
      placed({
        x: from.x + (to.x - from.x) * weight,
        y: from.y + (to.y - from.y) * weight,
        twist: from.twist + (to.twist - from.twist) * weight,
      });
  };
}
