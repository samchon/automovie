import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanRangeDegrees } from "../../internal/reach-range/prepareHumanRangeDegrees";
import { gestureSignal } from "./gestureSignal";

/*
 * The joints a gesture moves directly.
 *
 * Gestures of the head, shoulders and trunk are joint angles because no body
 * point is brought anywhere; the movement is the segment's own rotation: `nod`
 * flexes the head lightly (11.25 degrees) and back twice a second (head nods in
 * conversation are small and quick, Hadar et al. 1985, J Nonverbal Behav 9:214;
 * values provisional), `shakeHead` turns it lightly (17.5 degrees) either way
 * about 2.2 cycles a second (provisional), `shrug` raises both shoulder girdles
 * 18 degrees (provisional, inside the 30 degree elevation range), `chinLift`
 * extends the head 15 degrees, `squareShoulders` retracts the girdles about 10
 * and extends the chest 4, `slump` flexes the chest 12, the spine 6, the head
 * about 10 and protracts the girdles about 10 (display postures, provisional).
 * `ANGLES` states each as a level of the joint's range. `bow` is the trunk's
 * pitch, handled by the gesture law.
 */
export namespace gestureJoints {
  /*
   * The size of each joint gesture at full extent, signed clinical degrees: a
   * level of the joint's range, scaled where the provisional size the namespace
   * doc states lies between two levels (provisional, read from no measured
   * source except the nod's; `everydayGestureVerdicts` checks each gesture
   * happens).
   */
  export const ANGLES = {
    /*
     * The head's flexion in a nod.
     */
    nod: prepareHumanRangeDegrees("head", "flexion")("light"),

    /*
     * The head's turn either way in a shake.
     */
    shake: prepareHumanRangeDegrees("head", "external")("light"),

    /*
     * The girdles' rise in a shrug.
     */
    shrug: prepareHumanRangeDegrees("leftShoulder", "abduction")({
      level: "half",
      scale: 1.2,
    }),

    /*
     * The head's tilt in a shrug.
     */
    shrugHead: prepareHumanRangeDegrees("head", "abduction")("slight"),

    /*
     * The head's extension in a chin lift.
     */
    chinLift: prepareHumanRangeDegrees("head", "extension")({
      level: "light",
      scale: 1.2,
    }),

    /*
     * The girdles' retraction in squared shoulders.
     */
    square: prepareHumanRangeDegrees("leftShoulder", "extension")({
      level: "deep",
      scale: 0.9,
    }),

    /*
     * The chest's extension in squared shoulders.
     */
    squareChest: prepareHumanRangeDegrees("chest", "extension")({
      level: "light",
      scale: 0.8,
    }),

    /*
     * The chest's flexion in a slump.
     */
    slumpChest: prepareHumanRangeDegrees("chest", "flexion")({
      level: "light",
      scale: 1.2,
    }),

    /*
     * The spine's flexion in a slump.
     */
    slumpSpine: prepareHumanRangeDegrees("spine", "flexion")({
      level: "slight",
      scale: 0.75,
    }),

    /*
     * The head's flexion in a slump.
     */
    slumpHead: prepareHumanRangeDegrees("head", "flexion")({
      level: "light",
      scale: 0.9,
    }),

    /*
     * The girdles' protraction in a slump.
     */
    slumpGirdle: prepareHumanRangeDegrees("leftShoulder", "flexion")({
      level: "light",
      scale: 1.3,
    }),

    /*
     * The fingers' curl in a beckon.
     */
    beckon: prepareHumanRangeDegrees("leftIndexProximal", "flexion")("deep"),
  } as const;

  /*
   * The joints a gesture sets directly at a share of the stroke, given its
   * envelope (0 at rest, 1 in the stroke).
   * Parameter kind: The gesture.
   * Parameter cycles: Stroke cycles.
   * Parameter extent: Effort extent multiplier.
   * Returns: For a stroke share in [0, 1] and how far into the gesture the body
   * is, in [0, 1], the clinical degrees to add.
   */
  export function prepareAt(
    kind: IAutoMovieMotionHumanGestureStroke.Kind,
    cycles: number,
    extent: number,
  ): (u: number, envelope: number) => Angles {
    const pattern: ReturnType<typeof preparePattern> = preparePattern(
      kind,
      cycles,
      extent,
      false,
    );
    return (u: number, envelope: number): Angles => pattern({}, u, envelope);
  }

  /*
   * Add the same gesture deltas directly into one caller-owned joint record.
   * Parameter kind: The current admitted gesture kind.
   * Parameter cycles: Stroke cycles.
   * Parameter extent: Effort extent multiplier.
   * Returns: For the mutable output joint record already copied by the
   * gesture, a stroke share in [0,1] and the transport share in [0,1], the
   * record with the deltas added.
   */
  export function prepareAdd(
    kind: IAutoMovieMotionHumanGestureStroke.Kind,
    cycles: number,
    extent: number,
  ): (joints: Angles, u: number, envelope: number) => void {
    const pattern: ReturnType<typeof preparePattern> = preparePattern(
      kind,
      cycles,
      extent,
      true,
    );
    return (joints: Angles, u: number, envelope: number): void => {
      pattern(joints, u, envelope);
    };
  }
}

/*
 * The posture's clinical-degree joint record.
 */
type Angles = IAutoMovieMotionHumanPosture["joints"];

/*
 * Evaluate a joint gesture at a share, writing its deltas into the record, or
 * adding them to it.
 */
function preparePattern(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  cycles: number,
  extent: number,
  additive: boolean,
): (joints: Angles, u: number, envelope: number) => Angles {
  const turn: number = 2 * Math.PI * cycles;
  const shake: ReturnType<typeof gestureSignal.prepareOscillation> =
    gestureSignal.prepareOscillation(cycles);
  switch (kind) {
    case "nod":
      return (joints: Angles, u: number, envelope: number): Angles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "head",
          gestureJoints.ANGLES.nod * a * (0.5 - 0.5 * Math.cos(turn * u)),
          0,
          0,
        );
        return joints;
      };
    case "shakeHead":
      return (joints: Angles, u: number, envelope: number): Angles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "head",
          0,
          0,
          gestureJoints.ANGLES.shake * a * shake(u),
        );
        return joints;
      };
    case "shrug":
      return (joints: Angles, _u: number, envelope: number): Angles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "leftShoulder",
          0,
          gestureJoints.ANGLES.shrug * a,
          0,
        );
        write(
          joints,
          additive,
          "rightShoulder",
          0,
          gestureJoints.ANGLES.shrug * a,
          0,
        );
        write(
          joints,
          additive,
          "head",
          0,
          gestureJoints.ANGLES.shrugHead * a,
          0,
        );
        return joints;
      };
    case "chinLift":
      return (joints: Angles, _u: number, envelope: number): Angles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "head",
          gestureJoints.ANGLES.chinLift * a,
          0,
          0,
        );
        return joints;
      };
    case "squareShoulders":
      return (joints: Angles, _u: number, envelope: number): Angles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "leftShoulder",
          gestureJoints.ANGLES.square * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "rightShoulder",
          gestureJoints.ANGLES.square * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "chest",
          gestureJoints.ANGLES.squareChest * a,
          0,
          0,
        );
        return joints;
      };
    case "slump":
      return (joints: Angles, _u: number, envelope: number): Angles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "chest",
          gestureJoints.ANGLES.slumpChest * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "spine",
          gestureJoints.ANGLES.slumpSpine * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "head",
          gestureJoints.ANGLES.slumpHead * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "leftShoulder",
          gestureJoints.ANGLES.slumpGirdle * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "rightShoulder",
          gestureJoints.ANGLES.slumpGirdle * a,
          0,
          0,
        );
        return joints;
      };
    case "wave":
    case "raiseHand":
    case "cheer":
    case "stopPalm":
    case "point":
    case "palmsUp":
    case "beckon":
    case "clap":
    case "rubHands":
    case "palmsTogether":
    case "thumbsDown":
    case "touchFace":
    case "pushGlasses":
    case "scratchHead":
    case "bow":
      return (joints: Angles): Angles => joints;
  }
}

/*
 * Write one bone's delta, or add it to the bone's angles.
 */
function write(
  joints: Angles,
  additive: boolean,
  bone: AutoMovieHumanoidBone,
  flexion: number,
  abduction: number,
  twist: number,
): void {
  if (additive) {
    const was: readonly [number, number, number] = joints[bone] ?? ZERO;
    joints[bone] = [was[0] + flexion, was[1] + abduction, was[2] + twist];
  } else joints[bone] = [flexion, abduction, twist];
}

/*
 * The angles of a bone the record holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];
