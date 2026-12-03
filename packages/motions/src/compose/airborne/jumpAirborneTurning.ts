import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJumpAirborne,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createHumanPostureRotation } from "../../posture/internal/createHumanPostureRotation";
import type { IHumanPosturePreparationPlaced } from "../../posture/internal/IHumanPosturePreparationPlaced";
import { prepareHumanPosturePreparationTurned } from "../../posture/internal/prepareHumanPosturePreparationTurned";

/*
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
          ? prepareLanded(touchdownOf(turn(end)), end, settled)
          : (
              posture: IAutoMovieMotionHumanPosture,
            ): IAutoMovieMotionHumanPosture => posture,
      };
    },
  };
}

/*
 * The actual touchdown attitude: the planted ground phase absorbs the
 * landing and settles this pose offset after contact.
 */
function touchdownOf(touch: IAutoMovieHumanPostureRotation): ITouchdown {
  const turn: IAutoMovieQuaternion =
    touch.turn.w < 0
      ? { x: -touch.turn.x, y: -touch.turn.y, z: -touch.turn.z, w: -touch.turn.w }
      : touch.turn;
  const sine: number = Math.hypot(turn.x, turn.y, turn.z);
  if (sine <= 0) return STILL;
  const axis: IAutoMovieVector3 = {
    x: turn.x / sine,
    y: turn.y / sine,
    z: turn.z / sine,
  };
  const angle: number = (2 * Math.atan2(sine, turn.w) * 180) / Math.PI;
  return { about: touch.about, axis, angle };
}

/*
 * A landing posture's reader carrying the touchdown attitude away between
 * touchdown and settled.
 */
function prepareLanded(
  touch: ITouchdown,
  start: number,
  end: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const decay: (t: number) => { value: number } =
    AutoMovieEngineMotionSampling.prepareInertializeOffset(
      touch.angle,
      0,
      end - start,
    );
  const rotate: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(touch.axis);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    if (t < start || t >= end) return posture;
    const decayed: number = decay(t - start).value;
    return decayed === 0
      ? posture
      : {
          ...posture,
          rotation: {
            ...createHumanPostureRotation(
              touch.about,
              rotate(decayed),
            ),
            planted: true,
          },
        };
  };
}

/*
 * The turning a flight's plan members carry.
 */

/*
 * A flight's declared turns and the rotation the flight pass hands back.
 */
export interface IJumpAirborneTurningTurning {
  /*
   * Takeoff in action-local seconds, reconstructed from the authored flight
   * share and duration.
   */
  start: number;
  /*
   * Touchdown in action-local seconds, reconstructed from the authored flight
   * share and duration.
   */
  end: number;

  /*
   * The plan's flight, none for a flight with no turns.
   */
  flight: IAutoMovieMotionHumanFlight | undefined;

  /*
   * The readers with the rotation the flight pass hands back, unchanged
   * postures without one. The turned landing's check runs as it is handed
   * over.
   */
  turned: (
    turn: ((t: number) => IAutoMovieHumanPostureRotation) | undefined,
  ) => IJumpAirborneTurningReaders;
}

/*
 * The readers of postures with a flight's rotation.
 */
export interface IJumpAirborneTurningReaders {
  /*
   * A posture in flight with the rotation handed back, unchanged outside the
   * flight; from touchdown the landing's offset (`landed`) carries it.
   * Parameter placed: The posture placed in flight, with its solve.
   * Parameter t: The jump's time.
   * Returns: The posture and its solve, turned.
   */
  flown: (
    placed: IHumanPosturePreparationPlaced,
    t: number,
  ) => IHumanPosturePreparationPlaced;

  /*
   * A landing posture carrying the flight's touchdown attitude away: the
   * laws' own rule at a change of motion (Bollo 2018, inertialization). The
   * turn the flight hands back at touchdown, its residual from the landing's
   * unturned attitude decays on Bollo's quintic (`inertializeOffset`) over
   * the landing's absorption, from touchdown to settled, as a rigid turn
   * about the touchdown centre. The two-foot contact arrests the free-flight
   * angular rate at the impact. A posture rotation turns the root and the
   * free goals only, so the planted feet keep their places and the legs are
   * re-solved onto them.
   * Parameter posture: The landing posture.
   * Parameter t: The jump's time.
   * Returns: The posture, turned by the decaying offset, or unchanged outside
   * the absorption, without a handed-back turn or with an admitted turned
   * stance.
   */
  landed: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture;
}

/*
 * An upright touchdown has no attitude offset.
 */
const STILL: ITouchdown = {
  about: { x: 0, y: 0, z: 0 },
  axis: { x: 0, y: 1, z: 0 },
  angle: 0,
};

/*
 * The flight's actual touchdown attitude: centre, world axis and angle in
 * degrees.
 */
interface ITouchdown {
  /*
   * The touchdown centre the turn is about, world metres.
   */
  about: IAutoMovieVector3;

  /*
   * The turn's unit axis, world.
   */
  axis: IAutoMovieVector3;

  /*
   * The turn's angle, degrees.
   */
  angle: number;
}
