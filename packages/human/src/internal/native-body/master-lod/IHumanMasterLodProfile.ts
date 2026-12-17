import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanMasterLodGrid } from "./IHumanMasterLodGrid";
import type { IHumanMasterLodMouthProfile } from "./IHumanMasterLodMouthProfile";

/**
 * Complete fixed-topology master LOD profile pairing construction band
 * densities, per-face realization chords and decoupled display-grid budgets
 * for the body, eye globes and oral pieces.
 *
 * Analytic conic-loft surfaces and all join/port/split/trim operators remain
 * at full precision; only operator band sampling and final display grids are
 * bounded so total skinned vertices stay in the 40k–80k runtime budget while
 * preserving seam watertightness, close-up feature tolerances and exact
 * `[owner, station, phase]` coordinates for skinning and live parametric edits.
 */
export interface IHumanMasterLodProfile {
  /** Construction and operator-band parameter preset. */
  readonly construction: IHumanBodyConstructionParams;

  /** Default body realization chord tolerance, metres. */
  readonly chord: number;

  /** Per-face body chord overrides (`#5146-C`), metres. */
  readonly chords: ReadonlyMap<string, number>;

  /** Per-face body display-grid budgets decoupled from analytic loft knots. */
  readonly grid: ReadonlyMap<string, IHumanMasterLodGrid>;

  /** Eye globe realization chord tolerance, metres. */
  readonly eyeChord: number;

  /** Eye globe display-grid budgets (`eye.globe`). */
  readonly eyeGrid: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>;

  /** Mouth piece realization chord, collar counts and display grids. */
  readonly mouth: IHumanMasterLodMouthProfile;
}
