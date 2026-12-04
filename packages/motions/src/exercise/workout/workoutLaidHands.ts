import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanPlacedWrist } from "../../compose/internal/prepareHumanPlacedWrist";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { prepareExerciseKeyPinned } from "../../internal/exercise-keys/prepareExerciseKeyPinned";
import { prepareExerciseKeyAt } from "../../internal/exercise-keys/prepareExerciseKeyAt";

/*
 * Build the placed arms that lay the palms.
 * Parameter props: What the laid hands are built from.
 * Returns: The placed arm primitives, both arms.
 */
export function workoutLaidHands(
  props: workoutLaidHands.IProps,
): IAutoMovieMotionHumanPrimitive[] {
  const context: IAutoMovieMotionHumanActionContext = props.context;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const duration: number = props.clock.end;
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const forward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: props.yaw,
  })({ x: 0, y: 0, z: 1 });
  const handBones: readonly AutoMovieHumanoidBone[] = ["leftHand", "rightHand"];
  const hands: ReturnType<ReturnType<typeof StrikingBody.prepareTrunk>> =
    props.held
      ? preparePoseBones(body, handBones)(context.entry.pose)
      : StrikingBody.prepareTrunk(
          body,
          handBones,
        )(
          prepareExerciseKeyPinned(
            body,
            props.yaw,
            props.kind.pin,
            props.pins,
          )(props.first, props.at, project),
        );
  const restored: IAutoMoviePose | undefined = props.restored;
  for (const side of ["left", "right"] as const) {
    const wrist: IAutoMovieVector3 = prepareExerciseKeyAt(
      body,
      `${side}Hand`,
    )(hands);
    const laid: IAutoMovieVector3 = prepareHumanPlacedWrist(body, side)({
      point: { x: 0, y: 0, z: 0 },
      facing: { x: 0, y: -1, z: 0 },
      forward,
    });
    const point: IAutoMovieVector3 = {
      x: wrist.x - laid.x,
      y: 0,
      z: wrist.z - laid.z,
    };
    const placed: ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> = {
      point,
      facing: { x: 0, y: -1, z: 0 },
      forward,
    };
    const anglesOf: ReturnType<typeof prepareHumanArmAnglesAngles> =
      prepareHumanArmAnglesAngles(side);
    function arm(
      start: number,
      end: number,
      rest: IAutoMoviePose,
    ): IAutoMovieMotionHumanPrimitive[] {
      return humanPlacedArm({
        body,
        side,
        start,
        end,
        rest: anglesOf(rest),
        weight: props.present,
        place: (): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> =>
          placed,
      });
    }
    const release: number =
      restored === undefined ? duration : props.clock.time("release");
    primitives.push(
      ...arm(0, release, context.entry.pose),
      ...(restored === undefined ? [] : arm(release, duration, restored)),
    );
  }
  return primitives;
}

/*
 * A workout's hands laid on the floor: each palm flat under where the first
 * pinned posture (or, for a held floor stance, the entry) has the hand, held
 * there by the placed arm while the exercise is present (`workout`).
 */
export namespace workoutLaidHands {
  /*
   * What the laid hands are built from.
   */
  export interface IProps {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext;

    /*
     * The exercise.
     */
    kind: IAutoMovieMotionHumanWorkoutKind;

    /*
     * The first key.
     */
    first: IAutoMovieMotionHumanExerciseKey.IKey;

    /*
     * The heading, degrees about +Y.
     */
    yaw: number;

    /*
     * Where the bearing bones stay, world metres.
     */
    at: IAutoMovieVector3;

    /*
     * The bones the pin holds.
     */
    pins: readonly AutoMovieHumanoidBone[];

    /*
     * Whether the hands are already laid by a held floor stance at the entry.
     */
    held: boolean;

    /*
     * The pose the body rises to, when it rises back to a recovered stance.
     */
    restored: IAutoMoviePose | undefined;

    /*
     * How present the exercise is at a second, in [0, 1].
     */
    present: (t: number) => number;

    /*
     * The action's clock.
     */
    clock: IAutoMovieMotionClock;
  }
}
