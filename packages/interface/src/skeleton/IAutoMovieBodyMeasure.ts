/**
 * The anthropometric measures of one humanoid body that motion laws scale from:
 * joint-centre heights and spacings, segment lengths, girths, foot and head
 * extents in metres, and mass in kilograms.
 *
 * Measures are read on the canonical rest (VRM 1.0 T-pose, +Y up, facing +Z,
 * left toward +X, floor at Y = 0). Lengths follow Winter, Biomechanics and
 * Motor Control of Human Movement, 4th ed., ch. 4. Every field is a finite
 * positive number; producers validate it. The record holds no pose, identity or
 * skeleton reference.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieBodyMeasure {
  /** Floor to vertex, metres. */
  stature: number;

  /** Body mass, kilograms. */
  mass: number;

  /** Height of the hip joint centres, metres. */
  hipHeight: number;

  /** Half the distance between the two hip joint centres, metres. */
  hipHalfWidth: number;

  /** Height of the lumbar (`spine`) joint, metres. */
  waistHeight: number;

  /** Height of the thoracic (`chest`) joint, metres. */
  chestHeight: number;

  /** Height of the neck's base joint, metres. */
  neckHeight: number;

  /** Height of the head joint (atlanto-occipital), metres. */
  headHeight: number;

  /** Height of the eyes, metres. */
  eyeHeight: number;

  /** Radius of the head's collision sphere, metres. */
  headRadius: number;

  /** Height of the glenohumeral joint centres, metres. */
  shoulderHeight: number;

  /** Half the distance between the two glenohumeral centres, metres. */
  shoulderHalfWidth: number;

  /** Glenohumeral centre to elbow, metres. */
  upperArm: number;

  /** Elbow to wrist, metres. */
  forearm: number;

  /** Wrist to the middle fingertip, metres. */
  hand: number;

  /** Hip joint centre to knee, metres. */
  thigh: number;

  /** Knee to ankle, metres. */
  shank: number;

  /** Height of the ankle joint centre, metres. */
  ankleHeight: number;

  /** Heel to the tip of the longest toe, metres. */
  footLength: number;

  /** Horizontal distance from the ankle joint back to the heel, metres. */
  heel: number;

  /**
   * Breadth of the foot across the metatarsal heads, in metres: least
   * horizontal breadth at rest, square to the foot's long axis.
   */
  footBreadth: number;

  /**
   * Breadth of the hand across the metacarpal heads, in metres, the mean of
   * both hands. A Human body takes it from
   * `IAutoMovieHumanBodyAnthropometry.handBreadth`; a rig without a human
   * identity reads the hand's colliders across the knuckle line, which errs
   * wide by about 5 % on stock bodies.
   */
  handBreadth: number;

  /** Front-to-back depth of the chest, metres. */
  chestDepth: number;

  /** Side-to-side breadth of the chest, metres. */
  chestBreadth: number;

  /** Collision radius of the upper arm, metres. */
  upperArmRadius: number;

  /** Collision radius of the forearm, metres. */
  forearmRadius: number;

  /** Collision radius of the thigh, metres. */
  thighRadius: number;

  /** Collision radius of the shank, metres. */
  shankRadius: number;
}
