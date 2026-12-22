import type { AutoMovieHumanSide } from "@automovie/interface";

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

  /** The trunk's lean over each leg at the middle of its stance, positive toward it. Upright when absent. */
  readonly list?: Readonly<Record<AutoMovieHumanSide, number>>;

  /** The leg that swings straight. */
  readonly stiff?: AutoMovieHumanSide;
}
