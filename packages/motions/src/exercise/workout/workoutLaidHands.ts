import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMoviePose,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanPlacedWrist } from "../../compose/internal/humanPlacedWrist";
import { poseBones } from "../../posture/internal/poseBones";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { ExerciseKey } from "../internal/ExerciseKey";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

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
  const duration: number = props.clock.duration;
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const forward: IAutoMovieVector3 = humanFramePoint(
    { origin: { x: 0, y: 0, z: 0 }, yaw: props.yaw },
    { x: 0, y: 0, z: 1 },
  );
  const handBones: readonly AutoMovieHumanoidBone[] = ["leftHand", "rightHand"];
  const hands: ReturnType<typeof StrikingBody.trunk> = props.held
    ? poseBones(body, context.entry.pose, handBones)
    : StrikingBody.trunk(
        body,
        ExerciseKey.pinned(
          body,
          props.first,
          props.yaw,
          props.kind.pin,
          props.at,
          props.pins,
          project,
        ),
        handBones,
      );
  const restored: IAutoMoviePose | undefined = props.restored;
  for (const side of ["left", "right"] as const) {
    const wrist: IAutoMovieVector3 = ExerciseKey.at(body, hands, `${side}Hand`);
    const laid: IAutoMovieVector3 = humanPlacedWrist(body, side, {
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
    function arm(
      from: number,
      to: number,
      rest: IAutoMoviePose,
    ): IAutoMovieMotionHumanPrimitive[] {
      return AutoMovieMotionHumanPlaced.arm({
        body,
        side,
        from,
        to,
        rest: humanArmAnglesAngles(rest, side),
        weight: props.present,
        place: (): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> =>
          placed,
      });
    }
    const release: number =
      restored === undefined ? duration : props.clock.at("release");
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
    present: (seconds: number) => number;

    /*
     * The action's clock.
     */
    clock: IAutoMovieMotionClock;
  }
}
