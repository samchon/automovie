import type {
  IAutoMovieMinimumJerk,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";
import { prepareMotionUnitRatio } from "./prepareMotionUnitRatio";

/** Compose unit displacements and their first two time derivatives. */
export function prepareMotionSuperposedMinimumJerk(
  units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
): (
  origin: IAutoMovieVector3,
  t: number,
) => IAutoMovieSuperposeMinimumJerk.IState {
  const prepared: readonly IPreparedUnit[] = units.map(
    (unit: IAutoMovieSuperposeMinimumJerk.IUnit): IPreparedUnit => {
      const duration: number = unit.end - unit.start;
      return {
        displacement: unit.displacement,
        duration,
        square: duration * duration,
        ratio: prepareMotionUnitRatio(unit),
      };
    },
  );
  const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    origin: IAutoMovieVector3,
    t: number,
  ): IAutoMovieSuperposeMinimumJerk.IState => {
    const position: IAutoMovieVector3 = { ...origin };
    const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const acceleration: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { displacement, duration, square, ratio } of prepared) {
      const { s, ds, dds }: IAutoMovieMinimumJerk.IProfile = profile(
        ratio(t),
      );
      position.x += displacement.x * s;
      position.y += displacement.y * s;
      position.z += displacement.z * s;
      velocity.x += (displacement.x * ds) / duration;
      velocity.y += (displacement.y * ds) / duration;
      velocity.z += (displacement.z * ds) / duration;
      acceleration.x += (displacement.x * dds) / square;
      acceleration.y += (displacement.y * dds) / square;
      acceleration.z += (displacement.z * dds) / square;
    }
    return { position, velocity, acceleration };
  };
}

/**
 * A superposed unit with its length, the square of it and its ratio reader.
 */
interface IPreparedUnit {
  displacement: IAutoMovieVector3;
  duration: number;
  square: number;
  ratio: (t: number) => number;
}
