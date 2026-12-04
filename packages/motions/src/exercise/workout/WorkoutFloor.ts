import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutFloor,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { standAbduction } from "../../compose/locomotion/standAbduction";
import { prepareHumanColliderMinima } from "../../internal/collider-placement/bounds/prepareHumanColliderMinima";
import { prepareExerciseKeyMean } from "../../internal/exercise-keys/prepareExerciseKeyMean";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { prepareWorkoutKeyFrames } from "../../internal/workout-planning/prepareWorkoutKeyFrames";
import { WorkoutKind } from "./WorkoutKind";
import { WorkoutFloorData } from "./internal/WorkoutFloorData";

/*
 * The exercises of the workout law done on the hands and the toes or feet : the
 * push-up, the plank, the mountain climber, the burpee, the downward dog and
 * the cobra.
 *
 * A prone support's pitch is solved on the body: the shoulders stand a share of
 * the arm's length above the floor over the toes (`plank`). Every other angle
 * is provisional, read off the exercise's usual description (ACSM's Guidelines,
 * 11th ed.; NSCA's Essentials of Strength Training, 4th ed.).
 *
 * First pass: the palms are laid where the first posture's angles put the
 * hands, so a body whose proportions differ from the keys' shows it in the
 * elbows; a burpee has no jump.
 */
export namespace WorkoutFloor {
  /*
   * The share of the straight arm's length the shoulders stand above the floor
   * in a plank (provisional): the elbows a little soft.
   */
  export const REACH: number = 0.95;

  /*
   * The whole-body pitch of a straight body on its toes with the shoulders at a
   * height.
   * Parameter body: The body.
   * Parameter height: The shoulders' height above the floor, metres.
   * Returns: Degrees; 90 is level.
   */
  export function plank(
    body: IAutoMovieMotionHumanBody,
    height: number,
  ): number {
    const length: number =
      body.measure.shoulderHeight - body.measure.ankleHeight;
    return 90 - (Math.asin(Math.min(1, height / length)) * 180) / Math.PI;
  }

  /*
   * The key of a family of keys by pitch whose shoulders stand a height above
   * its toes' joints.
   * Parameter body: The body.
   * Parameter height: The shoulders' height above the toes' joints, metres.
   * Parameter key: The key at a pitch, degrees.
   * Returns: The key whose pitch gives that height.
   */
  export function pitched(
    body: IAutoMovieMotionHumanBody,
    height: number,
    key: (pitch: number) => IAutoMovieMotionHumanExerciseKey.IKey,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const read: ReturnType<typeof prepareWorkoutKeyFrames> =
      prepareWorkoutKeyFrames(body, WorkoutFloorData.PITCHED);
    const arms: ReturnType<typeof prepareExerciseKeyMean> =
      prepareExerciseKeyMean(body, ["leftUpperArm", "rightUpperArm"]);
    const toes: ReturnType<typeof prepareExerciseKeyMean> =
      prepareExerciseKeyMean(body, ["leftToes", "rightToes"]);
    function above(pitch: number): number {
      const {
        posture: posed,
        bones,
      }: ReturnType<ReturnType<typeof prepareWorkoutKeyFrames>> = read(
        key(pitch),
      );
      return arms(posed, bones).y - toes(posed, bones).y;
    }
    let steep: number = 10;
    let level: number = 150;
    for (let i: number = 0; i < 20; i++) {
      const middle: number = (steep + level) / 2;
      if (above(middle) > height) steep = middle;
      else level = middle;
    }
    return key((steep + level) / 2);
  }

  /*
   * The key of a family of keys by roll that rests on its side on two supports
   * at once: the roll at which the lowest point of the `on` colliders lies
   * level with the lowest point of the `with` colliders, as a side plank lies
   * on its forearm and its feet.
   * Parameter body: The body.
   * Parameter on: The bones that bear besides the feet, such as a forearm and its
   * hand.
   * Parameter key: The key at a roll, degrees; negative tips the body to its left.
   * Returns: The key at that roll.
   */
  export function rolled(
    body: IAutoMovieMotionHumanBody,
    on: RegExp,
    key: (roll: number) => IAutoMovieMotionHumanExerciseKey.IKey,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const read: ReturnType<typeof prepareWorkoutKeyFrames> =
      prepareWorkoutKeyFrames(body);
    // How far the bearing bones' lowest point lies above the feet's, read by
    // the collider floor minimum's one owner over the two groups.
    // The colliders once each, in the order they first stand.
    const colliders: AutoMovieHumanoidBone[] = [
      ...body.colliders.bones,
    ].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    const minima: ReturnType<typeof prepareHumanColliderMinima> =
      prepareHumanColliderMinima(body, [
        colliders.filter((bone: AutoMovieHumanoidBone): boolean =>
          on.test(bone),
        ),
        colliders.filter((bone: AutoMovieHumanoidBone): boolean =>
          /(Foot|Toes)$/.test(bone),
        ),
      ]);
    function above(roll: number): number {
      const [bearing, feet]: number[] = minima(read(key(roll)).bones);
      return bearing! - feet!;
    }
    let upright: number = 0;
    let side: number = -90;
    for (let i: number = 0; i < 20; i++) {
      const middle: number = (upright + side) / 2;
      if (above(middle) > 0) upright = middle;
      else side = middle;
    }
    return key((upright + side) / 2);
  }

  /*
   * The exercises.
   */
  export const KINDS: Readonly<
    Record<
      IAutoMovieMotionHumanWorkoutFloor.Name,
      IAutoMovieMotionHumanWorkoutKind
    >
  > = {
    /*
     * A push-up: 1 s down, 1 s up (provisional).
     */
    pushUp: {
      base: "leaning",
      anchor: "hips",
      pin: ["leftToes", "rightToes"],
      hands: true,
      supports: WorkoutFloorData.PRONE,
      enter: 1.5,
      count: 5,
      route: (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        WorkoutKind.step(top(body), 1, "press", "top"),
        WorkoutKind.step(bottom(body), 1, "lower", "bottom"),
      ],
    },

    /*
     * A wide push-up: the hands 30 degrees out (provisional).
     */
    widePushUp: {
      base: "leaning",
      anchor: "hips",
      pin: ["leftToes", "rightToes"],
      hands: true,
      supports: WorkoutFloorData.PRONE,
      enter: 1.5,
      count: 5,
      route: (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        WorkoutKind.step(top(body, 30), 1, "press", "top"),
        WorkoutKind.step(bottom(body, 30), 1, "lower", "bottom"),
      ],
    },

    /*
     * A plank on the straight arms, held 30 s.
     */
    plank: {
      base: "leaning",
      anchor: "hips",
      pin: ["leftToes", "rightToes"],
      hands: true,
      supports: WorkoutFloorData.PRONE,
      enter: 1.5,
      count: 1,
      route: (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        WorkoutKind.pose(top(body), 0, 30),
      ],
    },

    /*
     * A mountain climber: from the plank, one knee driven to the chest,
     * alternating; the hands bear and stay.
     */
    mountainClimber: {
      base: "leaning",
      anchor: "hips",
      pin: ["leftHand", "rightHand"],
      hands: true,
      // The hands and the planted foot bear throughout; the driving foot
      // bears only as it stands back in the plank, the right foot first and
      // the left on alternate repetitions.
      supports: [
        { part: "leftHand", kind: "plant" },
        { part: "rightHand", kind: "plant" },
        { part: "leftFoot", kind: "plant" },
        { part: "rightFoot", kind: "plant", at: ["extended"] },
      ],
      alternate: true,
      enter: 1.5,
      count: 8,
      route: (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => {
        const up: IAutoMovieMotionHumanExerciseKey.IKey = top(body);
        return [
          WorkoutKind.step(up, 0.3, "back", "extended"),
          WorkoutKind.step(
            prepareExerciseKeyFrom(body)(
              { pitch: up.pitch, neck: -20 },
              { toes: 70, shoulder: up.pitch, elbow: 5, wrist: -90 },
              {},
              { hip: 100, knee: 110, toes: 0 },
            ),
            0.3,
            "drive",
            "kneeIn",
          ),
        ];
      },
    },

    /*
     * A burpee without its jump: a crouch on the hands, the feet shot back to
     * the plank and brought in again.
     */
    burpee: {
      base: "leaning",
      anchor: "hips",
      pin: ["leftHand", "rightHand"],
      hands: true,
      // The hands bear throughout; the feet bear crouched and in the plank,
      // and leave the floor as they are shot back and brought in between.
      supports: [
        { part: "leftHand", kind: "plant" },
        { part: "rightHand", kind: "plant" },
        { part: "leftFoot", kind: "plant", at: ["crouched"] },
        { part: "rightFoot", kind: "plant", at: ["crouched"] },
        { part: "leftFoot", kind: "plant", at: ["plank"] },
        { part: "rightFoot", kind: "plant", at: ["plank"] },
      ],
      enter: 0.8,
      count: 3,
      route: (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        WorkoutKind.step(
          prepareExerciseKeyFrom(body)(
            { pitch: 60, neck: -30 },
            {
              hip: 150,
              knee: 140,
              ankle: 25,
              toes: 30,
              shoulder: 60,
              elbow: 5,
              wrist: -70,
            },
          ),
          0.4,
          "feetIn",
          "crouched",
        ),
        WorkoutKind.step(top(body), 0.4, "feetBack", "plank", 0.3),
      ],
    },

    /*
     * The downward dog of yoga: the hips high over the flat feet and the hands,
     * held 15 s (provisional).
     */
    downwardDog: {
      base: "leaning",
      anchor: "hips",
      pin: ["leftFoot", "rightFoot"],
      hands: true,
      supports: WorkoutFloorData.PRONE,
      enter: 2,
      count: 1,
      route: (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        WorkoutKind.pose(
          prepareExerciseKeyFrom(body)(
            { pitch: 140, neck: 10 },
            { hip: 105, ankle: 35, shoulder: 175, elbow: 3, wrist: -50 },
          ),
          0,
          15,
        ),
      ],
    },

    /*
     * The cobra of yoga: lying face down, the chest raised over the hands, held
     * 10 s (provisional).
     */
    cobra: {
      base: "lying",
      anchor: "hips",
      pin: ["leftUpperLeg", "rightUpperLeg"],
      hands: true,
      supports: [
        { part: "leftHand", kind: "plant" },
        { part: "rightHand", kind: "plant" },
      ],
      enter: 2.4,
      count: 1,
      route: (
        body: IAutoMovieMotionHumanBody,
      ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
        WorkoutKind.step(
          prepareExerciseKeyFrom(body)(
            { pitch: 88, neck: -10 },
            { ankle: -45, shoulder: -10, raise: 20, elbow: 140, wrist: -80 },
          ),
          1.5,
          "lower",
          "prone",
        ),
        WorkoutKind.pose(
          prepareExerciseKeyFrom(body)(
            { pitch: 78, spine: [-20, 0, 0], chest: [-20, 0, 0], neck: -25 },
            {
              hip: -10,
              ankle: -45,
              shoulder: -10,
              raise: 20,
              elbow: 140,
              wrist: -80,
            },
          ),
          1.5,
          10,
        ),
      ],
    },
  };

  /*
   * The top of a push-up: a straight body on the toes and the straight arms;
   * the hands `raise` degrees out, the relaxed arm's abduction when unstated
   * (`stand.abduction`).
   */
  function top(
    body: IAutoMovieMotionHumanBody,
    raise: number = standAbduction(body),
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
      prepareExerciseKeyFrom(body);
    return pitched(
      body,
      REACH * (body.measure.upperArm + body.measure.forearm),
      (pitch: number): IAutoMovieMotionHumanExerciseKey.IKey =>
        keyed(
          { pitch, neck: -20 },
          { toes: 70, shoulder: pitch, raise, elbow: 5, wrist: -90 },
        ),
    );
  }

  /*
   * The bottom of a push-up: the same line lowered until the upper arms are
   * level, the shoulders at the elbows' height over upright forearms (NSCA's
   * description of the bottom position); the hands `raise` degrees out as at
   * the top.
   */
  function bottom(
    body: IAutoMovieMotionHumanBody,
    raise: number = standAbduction(body),
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
      prepareExerciseKeyFrom(body);
    return pitched(
      body,
      body.measure.forearm,
      (pitch: number): IAutoMovieMotionHumanExerciseKey.IKey =>
        keyed(
          { pitch, neck: -25 },
          { toes: 70, shoulder: pitch - 60, raise, elbow: 100, wrist: -90 },
        ),
    );
  }
}
