/** How a body carries its trunk, arms and heels on a route. Angles are clinical degrees. */
export interface ITravelCarriage {
  /** Shoulder flexion either way about `flexion`. */
  readonly shoulder: number;

  /** The flexion that the shoulder swings about. */
  readonly flexion: number;

  /** Shoulder abduction, added to the entered one. */
  readonly abduction: number;

  /** Mean elbow flexion and its swing. */
  readonly elbow: number;
  readonly bend: number;

  /** The trunk's forward lean about the hips. */
  readonly lean: number;

  /** Metres that the pelvis rides over its usual height, and how much it moves up and down. */
  readonly rise: number;
  readonly bob: number;

  /** Heel elevation about the ball. */
  readonly heels: number;
}
