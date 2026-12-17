/**
 * One wearer's face landmarks on the unwrapped face, as UMA's
 * `UMAWrinkleFaceLandmarks` after `ResolveLandmarks`.
 *
 * The face is unwrapped around a vertical axis. Places are millimetres: the arc
 * across the face, positive on the wearer's right, then the rest height. Paired
 * landmarks give the right side, and the left is its mirror image.
 */
export interface IHumanFaceLandmarks {
  /** Forward place of the unwrapping axis, rest metres. */
  readonly axis: number;

  /** Radius of the unwrapping cylinder, metres. */
  readonly radius: number;

  /** Eye centre. */
  readonly eye: readonly [number, number];

  /** Outer corner of the eye opening. */
  readonly eyeOuter: readonly [number, number];

  /** Half width and half height of the eye opening. */
  readonly eyeRadius: readonly [number, number];

  /** Highest point of the brow. */
  readonly browPeak: readonly [number, number];

  /** Root of the nose on the midline. */
  readonly noseRoot: readonly [number, number];

  /** Top of the crease where the nostril wing meets the cheek. */
  readonly noseWing: readonly [number, number];

  /** Corner of the mouth. */
  readonly mouthCorner: readonly [number, number];

  /** Centre of the chin pad. */
  readonly chin: readonly [number, number];

  /** Height of the forehead's top. */
  readonly foreheadTop: number;

  /** Height of the nose's base. */
  readonly noseBase: number;

  /** Height of the upper vermilion border on the midline. */
  readonly upperLipBorder: number;

  /** Height of the lower vermilion border on the midline. */
  readonly lowerLipBorder: number;

  /** Height of the line the lips close along. */
  readonly mouthLine: number;

  /** Height of the chin's lowest point. */
  readonly menton: number;
}
