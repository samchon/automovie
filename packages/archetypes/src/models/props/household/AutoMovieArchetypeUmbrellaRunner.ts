import { UMBRELLA_RUNNER_OPEN } from "../../../internal/handheld-accessories/UMBRELLA_RUNNER_OPEN";
import { UMBRELLA_RUNNER_RIBS } from "../../../internal/handheld-accessories/UMBRELLA_RUNNER_RIBS";
import { UMBRELLA_RUNNER_STEP } from "../../../internal/handheld-accessories/UMBRELLA_RUNNER_STEP";
import { UMBRELLA_RUNNER_STRETCHER } from "../../../internal/handheld-accessories/UMBRELLA_RUNNER_STRETCHER";
import { UMBRELLA_RUNNER_STRETCHER_AT } from "../../../internal/handheld-accessories/UMBRELLA_RUNNER_STRETCHER_AT";

/**
 * A stick umbrella's opening mechanism: the runner sliding up the shaft and the
 * ribs it raises through their stretchers.
 *
 * Each rib hangs from the top notch at the shaft's top; a stretcher joins a
 * point `STRETCHER_AT` of the way down the rib to the runner. With the rib at
 * `phi` from hanging straight down, the triangle of rib, stretcher and shaft
 * fixes the runner's place, so pushing it up the shaft swings every rib out
 * together, tabled every `STEP` degrees. Open, the ribs stand
 * `OPEN` degrees from hanging, and their length makes the canopy's span the
 * model's open diameter, so the canopy's size follows the runner: its radius is
 * the rib's length times `sin(phi)`.
 */
export namespace AutoMovieArchetypeUmbrellaRunner {
  /** Authored count of ribs. */
  export const RIBS: number = UMBRELLA_RUNNER_RIBS;

  /** Authored angle of the open ribs from hanging, degrees. */
  export const OPEN: number = UMBRELLA_RUNNER_OPEN;

  /**
   * Authored place where the stretcher joins the rib, as a share of the rib's
   * length down from the notch.
   */
  export const STRETCHER_AT: number = UMBRELLA_RUNNER_STRETCHER_AT;

  /** Authored length of the stretcher as a share of the rib's. */
  export const STRETCHER: number = UMBRELLA_RUNNER_STRETCHER;

  /** The opening table's step, degrees. */
  export const STEP: number = UMBRELLA_RUNNER_STEP;

  /**
   * A rib's hinge id, `rib0` to `rib7`, rib `i` at `i` eighths of a turn from
   * `+Z` toward `+X`.
   */
  export type Rib = `rib${number}`;

  /**
   * The affordance ids this mechanism adds to an umbrella:
   *
   * - `runner`: the runner on the shaft at its furled place, a slider whose
   *   travel pushes it up the shaft (along the frame's `+X`) to open the
   *   umbrella; the hand pushes it up or draws it down.
   * - `rib0` to `rib7`: each rib's hinge at the top notch, its axis along the
   *   tangent there, opening up to `OPEN` degrees from hanging. Each follows
   *   the runner's travel through the stretcher's triangle, tabled every `STEP`
   *   degrees, so every rib opens together as the runner rises.
   */
  export type Affordance = "runner" | Rib;
}
