import type { Carriage as MartialArtStanceFormsCarriage } from "./Carriage";

/**
 * Provisional blocking values for the shared entry, transfer and reset.
 */
export interface IForm {
  /**
   * Lead mark ahead of the rear foot in statures.
   */
  stride: number;

  /**
   * Minimum knee bend under the fully opened pose, in degrees.
   */
  knee: number;

  /**
   * Entry and reset duration in seconds, before manner scaling.
   */
  step: number;

  /**
   * Forward and return transfer durations in seconds.
   */
  shift: readonly [forward: number, back: number];

  /**
   * Initial share of the stance span, then forward and backward changes.
   */
  weight: readonly [ready: number, forward: number, back: number];

  /**
   * Opening pelvis heading offset and further turn toward the second mark, in
   * degrees.
   */
  turn: readonly [ready: number, back: number];

  /**
   * The style's upper body path or held guard.
   */
  arms: MartialArtStanceFormsCarriage;

  /**
   * The moving foot's arc height in statures; 0.025 when absent.
   */
  lift?: number;

  /**
   * Whether the moving foot steps out to the side instead of along the line.
   */
  lateral?: boolean;
}
