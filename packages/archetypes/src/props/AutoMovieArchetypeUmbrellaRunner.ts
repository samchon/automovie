import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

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
    const rib: number = canopy / 2 / Math.sin((OPEN * Math.PI) / 180);
    function below(phi: number): number {
      const a: number = STRETCHER_AT * rib;
      const k: number = STRETCHER * rib;
      const s: number = a * Math.sin((phi * Math.PI) / 180);
      return a * Math.cos((phi * Math.PI) / 180) + Math.sqrt(k * k - s * s);
    }
    const furled: number = below(0);
    const angles: number[] = [];
    for (let phi: number = 0; phi < OPEN; phi += STEP) angles.push(phi);
    angles.push(OPEN);
    const table: IAutoMovieAffordanceCoupling.IPoint[] = angles.map(
      (phi: number): IAutoMovieAffordanceCoupling.IPoint => ({
        leader: furled - below(phi),
        follower: phi,
      }),
    );
    const travel: number = furled - below(OPEN);
    const notch: number = length;
    builder.rod(
      "runner",
      0.012,
      AutoMovieEngineVector3.create(0, notch - furled - 0.015, 0),
      AutoMovieEngineVector3.create(0, notch - furled + 0.015, 0),
      { color: "#2c2f33" },
    );
    builder.affordance({
      id: "runner",
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, notch - furled, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel,
      parts: ["runner"],
    });
    for (let i: number = 0; i < RIBS; ++i) {
      const theta: number = (2 * Math.PI * i) / RIBS;
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        Math.sin(theta),
        0,
        Math.cos(theta),
      );
      const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        0.012 * out.x,
        0,
        0.012 * out.z,
      );
      const id: Rib = `rib${i}`;
      builder.box(
        id,
        AutoMovieEngineVector3.create(0.004, rib, 0.004),
        AutoMovieEngineVector3.create(pivot.x, notch - rib / 2, pivot.z),
        { color: "#1f2a44" },
      );
      builder.affordance({
        id,
        kind: "hinge",
        extent: null,
        travel: OPEN,
        parts: [id],
        // The rib swings out about the tangent at the notch.
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(pivot.x, notch, pivot.z),
          AutoMovieEngineVector3.create(-Math.cos(theta), 0, Math.sin(theta)),
          out,
        ),
        follows: { type: "table", id: "runner", table },
      });
    }
  }
}
