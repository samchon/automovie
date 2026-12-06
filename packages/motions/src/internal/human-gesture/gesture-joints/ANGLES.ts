import { prepareHumanRangeDegrees } from "../../reach-range/prepareHumanRangeDegrees";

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

/**
 * The size of each joint gesture at full extent, signed clinical degrees: a
 * level of the joint's range, scaled where the provisional size the namespace
 * doc states lies between two levels (provisional, read from no measured
 * source except the nod's; `everydayGestureVerdicts` checks each gesture
 * happens).
 */
export const ANGLES = {
  /**
   * The head's flexion in a nod.
   */
  nod: prepareHumanRangeDegrees("head", "flexion")("light"),

  /**
   * The head's turn either way in a shake.
   */
  shake: prepareHumanRangeDegrees("head", "external")("light"),

  /**
   * The girdles' rise in a shrug.
   */
  shrug: prepareHumanRangeDegrees("leftShoulder", "abduction")({
    level: "half",
    scale: 1.2,
  }),

  /**
   * The head's tilt in a shrug.
   */
  shrugHead: prepareHumanRangeDegrees("head", "abduction")("slight"),

  /**
   * The head's extension in a chin lift.
   */
  chinLift: prepareHumanRangeDegrees("head", "extension")({
    level: "light",
    scale: 1.2,
  }),

  /**
   * The girdles' retraction in squared shoulders.
   */
  square: prepareHumanRangeDegrees("leftShoulder", "extension")({
    level: "deep",
    scale: 0.9,
  }),

  /**
   * The chest's extension in squared shoulders.
   */
  squareChest: prepareHumanRangeDegrees("chest", "extension")({
    level: "light",
    scale: 0.8,
  }),

  /**
   * The chest's flexion in a slump.
   */
  slumpChest: prepareHumanRangeDegrees("chest", "flexion")({
    level: "light",
    scale: 1.2,
  }),

  /**
   * The spine's flexion in a slump.
   */
  slumpSpine: prepareHumanRangeDegrees("spine", "flexion")({
    level: "slight",
    scale: 0.75,
  }),

  /**
   * The head's flexion in a slump.
   */
  slumpHead: prepareHumanRangeDegrees("head", "flexion")({
    level: "light",
    scale: 0.9,
  }),

  /**
   * The girdles' protraction in a slump.
   */
  slumpGirdle: prepareHumanRangeDegrees("leftShoulder", "flexion")({
    level: "light",
    scale: 1.3,
  }),

  /**
   * The fingers' curl in a beckon.
   */
  beckon: prepareHumanRangeDegrees("leftIndexProximal", "flexion")("deep"),
} as const;
