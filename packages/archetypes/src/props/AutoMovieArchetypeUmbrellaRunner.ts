import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";

import { furlUmbrellaRunnerArchetype } from "../internal/handheld-accessories/furlUmbrellaRunnerArchetype";

/**
 * A stick umbrella's opening mechanism: the runner sliding up the shaft and the
 * ribs it raises through their stretchers.
 *
 * Each rib hangs from the top notch at the shaft's top; a stretcher joins a
 * point `STRETCHER_AT` of the way down the rib to the runner. With the rib at
 * `phi` from hanging straight down, the runner stands `a cos(phi) + sqrt(k^2 -
 * a^2 sin^2(phi))` below the notch, by the triangle of rib, stretcher and shaft
 * (`a` the rib's joint, `k` the stretcher), so pushing the runner up the shaft
 * swings every rib out together. A rib's opening follows the runner's travel
 * through that relation, tabled every `STEP` degrees. Open, the ribs stand
 * `OPEN` degrees from hanging, and their length makes the canopy's span the
 * model's open diameter, so the canopy's size follows the runner: its radius is
 * the rib's length times `sin(phi)`.
 */
export namespace AutoMovieArchetypeUmbrellaRunner {
  /** The ribs, as stick umbrellas commonly have eight: a construction estimate. */
  export const RIBS: number = 8;

  /**
   * The open ribs' angle from hanging, degrees: a construction estimate for a
   * canopy whose ribs droop a little below level.
   */
  export const OPEN: number = 75;

  /**
   * Where the stretcher joins the rib, as a share of its length down from the
   * notch: a construction estimate.
   */
  export const STRETCHER_AT: number = 0.3;

  /** The stretcher's length, as a share of the rib's: a construction estimate. */
  export const STRETCHER: number = 0.35;

  /** The opening table's step, degrees. */
  export const STEP: number = 15;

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

  /**
   * Add the runner and the furled ribs to a closed umbrella.
   *
   * @param builder The umbrella's builder.
   * @param length The closed length: the notch stands at the shaft's top.
   * @param canopy The open canopy's diameter, metres.
   */
  export function furl<Id extends string, D extends string>(
    builder: AutoMovieArchetypeBuilder<Affordance | Id, D>,
    length: number,
    canopy: number,
  ): void {
    return furlUmbrellaRunnerArchetype<Id, D>(builder, length, canopy);
  }
}
