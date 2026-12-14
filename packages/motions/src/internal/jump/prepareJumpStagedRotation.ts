import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanFlightTurns,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FLIGHT_ROTATION_SOMERSAULT } from "../airborne-motion/FLIGHT_ROTATION_SOMERSAULT";
import { FLIGHT_ROTATION_TWIST } from "../airborne-motion/FLIGHT_ROTATION_TWIST";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import type { IJumpAirborneTurningTurning } from "./IJumpAirborneTurningTurning";

/**
 * Stage the jump's signed turns about its existing ballistic centre.
 *
 * The angles advance linearly from take-off to touchdown in the authored
 * turn order. The airborne shape itself keeps the jump's fixed heading.
 */
export function prepareJumpStagedRotation(
  turns: IAutoMovieMotionHumanFlightTurns,
  heading: number,
  start: number,
  end: number,
  centreAt: (t: number) => IAutoMovieVector3,
): Parameters<IJumpAirborneTurningTurning["turned"]>[0] {
  const orientation: IAutoMovieQuaternion = humanFrameTurn(heading);
  const axes: IAutoMovieQuaternion =
    turns.frame === undefined
      ? orientation
      : AutoMovieCoreQuaternion.multiply(orientation, turns.frame);
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(axes);
  const duration: number = end - start;
  const somersault: number = turns.somersault * 360;
  const twist: number = turns.twist * 360;
  return (
    t: number,
    centre?: IAutoMovieVector3,
  ): IAutoMovieHumanPostureRotation => {
    const ratio: number = (t - start) / duration;
    const local: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      FLIGHT_ROTATION_SOMERSAULT(somersault * ratio),
      FLIGHT_ROTATION_TWIST(twist * ratio),
    );
    return {
      about: centre ?? centreAt(t),
      turn: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.multiply(axes, local),
          inverse,
        ),
      ),
    };
  };
}
