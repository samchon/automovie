import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a limb goal on a minimum-jerk share between two.
 *
 * @param a The goal left.
 * @returns The reader, from the goal reached, of the reader of the goal from
 *   the ratio, clamped to 0 to 1.
 */
export function prepareCrutchSitKitBlend(
  a: IAutoMovieHumanLimbGoal,
): (
  b: IAutoMovieHumanLimbGoal,
) => (ratio: number) => IAutoMovieHumanLimbGoal {
  const left: IAutoMovieQuaternion =
    a.rotation ?? AutoMovieEngineQuaternion.identity();
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    b: IAutoMovieHumanLimbGoal,
  ): ((ratio: number) => IAutoMovieHumanLimbGoal) => {
    const point: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(a.point, b.point);
    const bend: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(a.bend, b.bend);
    const turn: (ratio: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
        left,
        b.rotation ?? AutoMovieEngineQuaternion.identity(),
      );
    return (ratio: number): IAutoMovieHumanLimbGoal => {
      const s: number = share(Math.min(1, Math.max(0, ratio)));
      return {
        ...b,
        point: point(s),
        bend: bend(s),
        rotation: turn(s),
      };
    };
  };
}
