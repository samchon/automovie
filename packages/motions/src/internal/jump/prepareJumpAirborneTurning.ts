import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanJumpAirborne,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanPosturePreparationTurned } from "../body-kinematics/prepareHumanPosturePreparationTurned";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import type { IJumpAirborneTurningReaders } from "./IJumpAirborneTurningReaders";
import type { IJumpAirborneTurningTurning } from "./IJumpAirborneTurningTurning";
import { jumpAirborneTouchdownOf } from "./jumpAirborneTouchdownOf";
import { prepareJumpAirborneLanded } from "./prepareJumpAirborneLanded";

/**
 * A flight's turns as plan members: the somersault signed by its way, a side
 * salto's somersault frame turned a quarter about the long axis, and the
 * rotation kept once the pass hands it back.
 * Parameter body: The body the flight's solves are placed on.
 * Parameter rotation: The requested turns, none when absent.
 * Parameter takeoff: Seconds of the jump at take-off.
 * Parameter touchdown: Seconds of the jump at touchdown.
 * Parameter jumpEnd: The jump's end, seconds.
 * Parameter settled: Seconds of the jump where the landing's absorption ends.
 * Parameter touchdownRequirement: The native geometry target and check for the
 * returned rotation.
 * Returns: The turning.
 */
export function prepareJumpAirborneTurning(
  body: IAutoMovieMotionHumanBody,
  rotation: IAutoMovieMotionHumanJumpAirborne.IRotation | undefined,
  takeoff: number,
  touchdown: number,
  jumpEnd: number,
  settled: number,
  touchdownRequirement?: IAutoMovieMotionHumanFlight.ITouchdown,
): IJumpAirborneTurningTurning {
  const somersault: number =
    (rotation?.somersault ?? 0) * (rotation?.way === "backward" ? -1 : 1);
  const twist: number = rotation?.twist ?? 0;
  const sideways: boolean =
    rotation?.way === "left" || rotation?.way === "right";
  const flight: IAutoMovieMotionHumanFlight | undefined =
    somersault === 0 && twist === 0
      ? undefined
      : {
          start: takeoff / jumpEnd,
          end: touchdown / jumpEnd,
          momentum: {
            kind: "turns",
            somersault,
            twist,
            ...(sideways
              ? {
                  frame: AutoMovieEngineQuaternion.prepareAxisAngle({
                    x: 0,
                    y: 1,
                    z: 0,
                  })(rotation?.way === "left" ? 90 : -90),
                }
              : {}),
          },
          ...(touchdownRequirement === undefined
            ? {}
            : { touchdown: touchdownRequirement }),
        };
  // Every reader reconstructs seconds from the public shares. Use those
  // same representable boundaries for both phase selection and handback.
  const start: number =
    flight === undefined ? takeoff : flight.start * jumpEnd;
  const end: number = flight === undefined ? touchdown : flight.end * jumpEnd;
  // Turned footprints already place the body in the admitted terminal stance.
  const settles: boolean =
    touchdownRequirement?.turnedLanding !== true && settled > end;
  return {
    start,
    end,
    flight,
    turned: (
      turn: ((t: number) => IAutoMovieHumanPostureRotation) | undefined,
    ): IJumpAirborneTurningReaders => {
      if (turn === undefined)
        return {
          flown: (
            placed: IHumanPosturePreparationPlaced,
          ): IHumanPosturePreparationPlaced => placed,
          landed: (
            posture: IAutoMovieMotionHumanPosture,
          ): IAutoMovieMotionHumanPosture => posture,
        };
      if (touchdownRequirement?.turnedLanding === true)
        touchdownRequirement.check(turn(end));
      const turnedAt: ReturnType<typeof prepareHumanPosturePreparationTurned> =
        prepareHumanPosturePreparationTurned(body);
      return {
        flown: (
          placed: IHumanPosturePreparationPlaced,
          t: number,
        ): IHumanPosturePreparationPlaced =>
          // At touchdown itself the landing's offset is the flight's whole
          // turn there, so the landing starts from the attitude flight ends on.
          start <= t && t < end
            ? turnedAt(placed)(turn(t))
            : placed,
        landed: settles
          ? prepareJumpAirborneLanded(jumpAirborneTouchdownOf(turn(end)), end, settled)
          : (
              posture: IAutoMovieMotionHumanPosture,
            ): IAutoMovieMotionHumanPosture => posture,
      };
    },
  };
}
