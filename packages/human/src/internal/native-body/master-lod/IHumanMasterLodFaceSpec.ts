import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanMasterLodGrid } from "./IHumanMasterLodGrid";

/**
 * Regional display-grid budgets for a bilateral human body construction.
 *
 * Bilateral regions (`arm`, `hand`, `leg`, `finger`, `toe`, `auricle`, `breast`,
 * `nostril`, `eyePocket`) apply identically to both their positive-side owner
 * and its `.mirror` twin so the realized master topology remains bilaterally
 * symmetric.
 */
export interface IHumanMasterLodFaceSpec {
  /** Trunk + neck + head + face wall (typically refined via localized face windows). */
  readonly trunk: IHumanMasterLodGrid;

  /** Upper and lower arm wall (`arm` and `arm.mirror`). */
  readonly arm: IAutoMovieConstructionRealization.IFaceGrid;

  /** Hand wall (`hand` and `hand.mirror`). */
  readonly hand: IAutoMovieConstructionRealization.IFaceGrid;

  /** Leg and foot wall (`leg` and `leg.mirror`). */
  readonly leg: IAutoMovieConstructionRealization.IFaceGrid;

  /** Each finger family (`finger.*` and `finger.*.mirror`). */
  readonly finger: IAutoMovieConstructionRealization.IFaceGrid;

  /** Each toe family (`toe.*` and `toe.*.mirror`). */
  readonly toe: IAutoMovieConstructionRealization.IFaceGrid;

  /** Outer ear / auricle (`auricle` and `auricle.mirror`). */
  readonly ear: IAutoMovieConstructionRealization.IFaceGrid;

  /** Mammary mound (`breast` and `breast.mirror`). */
  readonly breast: IAutoMovieConstructionRealization.IFaceGrid;

  /** External nose wall (`nose`). */
  readonly nose: IAutoMovieConstructionRealization.IFaceGrid;

  /** Nostril cavity cutter (`nostril` and `nostril.mirror`). */
  readonly nostril: IAutoMovieConstructionRealization.IFaceGrid;

  /** Oral lining sac (`mouth.sac`). */
  readonly mouthSac: IAutoMovieConstructionRealization.IFaceGrid;

  /** Orbital pocket recess (`eye.pocket` and `eye.pocket.mirror`). */
  readonly eyePocket: IAutoMovieConstructionRealization.IFaceGrid;
}
