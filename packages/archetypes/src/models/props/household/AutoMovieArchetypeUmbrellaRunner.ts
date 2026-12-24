import { UMBRELLA_BUILD } from "../../../internal/handheld-accessories/UMBRELLA_BUILD";

/**
 * A stick umbrella's opening mechanism: the runner sliding up the shaft and the
 * ribs it raises through their stretchers.
 *
 * The constants are those of `AutoMovieArchetypeUmbrella.BUILD`, which an author
 * may replace by `build`.
 *
 * Each rib hangs from the notch at the shaft's top; a stretcher joins a
 * point `STRETCHER_AT` of the way down the rib to the runner. With the rib at
 * `phi` from hanging straight down, the triangle of rib, stretcher and shaft
 * fixes the runner's place, so pushing it up the shaft swings every rib out
 * together, tabled every `STEP` degrees. Open, the ribs stand `OPEN` degrees from
 * hanging, and their length makes the canopy's span the model's open diameter, so
 * the canopy's size follows the runner: its radius is the runner's and the rib's
 * length times `sin(phi)`.
 */
export namespace AutoMovieArchetypeUmbrellaRunner {
  /** Authored count of ribs. */
  export const RIBS: number = UMBRELLA_BUILD.ribs;

  /** Authored angle of the open ribs from hanging, degrees. */
  export const OPEN: number = UMBRELLA_BUILD.opening;

  /**
   * Authored place where the stretcher joins the rib, as a share of the rib's
   * length down from the notch.
   */
  export const STRETCHER_AT: number = UMBRELLA_BUILD.stretcherAt;

  /** Authored length of the stretcher as a share of the rib's. */
  export const STRETCHER: number = UMBRELLA_BUILD.stretcher;

  /** The opening table's step, degrees. */
  export const STEP: number = UMBRELLA_BUILD.step;

  /**
   * A rib's hinge id, `rib0` to `rib7` for eight ribs, rib `i` standing `i` shares
   * of a turn from `+Z` toward `+X`.
   */
  export type Rib = `rib${number}`;

  /**
   * The affordance ids this mechanism adds to an umbrella:
   *
   * - `runner`: the runner on the shaft, a slider along the frame's `+X`. On an
   *   umbrella that rests furled its travel goes up the shaft and opens it; on one
   *   that rests open it goes down and closes it.
   * - `rib0` to `rib7`: each rib's hinge at the notch, its axis along the tangent
   *   there, positive as it opens. Each follows the runner's travel through the
   *   stretcher's triangle, so every rib moves together.
   */
  export type Affordance = "runner" | Rib;
}
