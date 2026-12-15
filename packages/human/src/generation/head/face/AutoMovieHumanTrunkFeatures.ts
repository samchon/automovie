import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkFeaturesAll } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesAll";
import { humanTrunkFeaturesBaseSurface } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesBaseSurface";
import { humanTrunkFeaturesBreastDome } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesBreastDome";
import { humanTrunkFeaturesBreasts } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesBreasts";
import { humanTrunkFeaturesButtocks } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesButtocks";
import { humanTrunkFeaturesGlutealDome } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesGlutealDome";
import { humanTrunkFeaturesGuarded } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesGuarded";
import { humanTrunkFeaturesMidline } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesMidline";
import { humanTrunkFeaturesPhaseAt } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesPhaseAt";
import { humanTrunkFeaturesScapulae } from "../../../internal/trunk/trunk-features/humanTrunkFeaturesScapulae";

/**
 * The trunk's features merged into its chart: the breasts, the buttocks, the
 * umbilicus and the spinal furrow, each built in its own frame by its own
 * pieces and merged by a relief window over the column's base surface.
 *
 * The features read only the column, the landmark heights and the person's
 * tapes, so they can be built, drawn and measured without the rest of the
 * body.
 */
export namespace AutoMovieHumanTrunkFeatures {
  /**
   * The phase of a side's section at a lateral place: the bisection of the
   * section's spline over the quadrant's phases.
   *
   * @param controls The section's controls.
   * @param side The quadrant.
   * @param z Lateral place, mm.
   * @returns The phase, radians.
   */
  export function phaseAt(
    controls: readonly number[],
    side: IAutoMovieHumanTrunkQuadrant.Side,
    z: number,
  ): number {
    return humanTrunkFeaturesPhaseAt(controls, side, z);
  }

  /**
   * The trunk's base surface on a column: the body point at a height and a
   * phase, the section's rings remembered per height so a relief's net reads
   * each ring once.
   *
   * @param col The column.
   * @returns The base surface.
   */
  export function baseSurface(
    col: IAutoMovieHumanTrunkColumn.IColumn,
  ): IAutoMovieHumanTrunkReliefNet.IBase {
    return humanTrunkFeaturesBaseSurface(col);
  }

  /**
   * The breast's dome in its own frame.
   *
   * @param col The column.
   * @param sites The landmark heights and tapes.
   * @returns The left breast as a height field.
   */
  export function breastDome(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
  ): IAutoMovieHumanTrunkFeature {
    return humanTrunkFeaturesBreastDome(col, sites);
  }

  /**
   * The breasts merged into the column.
   *
   * @param col The column.
   * @param sites The landmark heights and tapes.
   * @returns The left and the right window.
   */
  export function breasts(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkFeaturesBreasts(col, sites);
  }

  /**
   * The gluteal mass in its own frame.
   *
   * @param col The column.
   * @param sites The landmark heights and the buttock's projection.
   * @returns The left buttock as a height field.
   */
  export function glutealDome(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
  ): IAutoMovieHumanTrunkFeature {
    return humanTrunkFeaturesGlutealDome(col, sites);
  }

  /**
   * The buttocks merged into the column.
   *
   * @param col The column.
   * @param sites The landmark heights and the buttock's projection.
   * @returns The left and the right window; none when the base already has the buttock's depth.
   */
  export function buttocks(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkFeaturesButtocks(col, sites);
  }

  /**
   * The scapular masses standing on the back's envelope at the axilla's height.
   *
   * @param col The column.
   * @param sites The landmark heights and the span.
   * @returns The left and the right window.
   */
  export function scapulae(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkFeaturesScapulae(col, sites);
  }

  /**
   * The umbilicus, the spinal furrow and the sternal notch.
   *
   * @param col The column.
   * @param sites The landmark heights.
   * @param diagnostics The list a broken carve is recorded in.
   * @returns The notch's window, the pit's and the furrow's.
   */
  export function midline(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
    diagnostics: IAutoMovieLoftContract.IDiagnostic[] | undefined = undefined,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkFeaturesMidline(col, sites, diagnostics);
  }

  /**
   * Every feature of the trunk. Each is an optional piece: one that cannot
   * keep its contract is left out, the base keeps its place there, and the
   * broken contract is recorded (`construction-levels.md`, Totality and
   * diagnostics).
   *
   * @param col The column.
   * @param sites The landmark heights and tapes.
   * @param diagnostics The list a broken feature is recorded in.
   * @returns The windows: both breasts, both blades and both buttocks (unions), the notch, the umbilicus and the furrow (carves).
   */
  export function all(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
    diagnostics: IAutoMovieLoftContract.IDiagnostic[] | undefined = undefined,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkFeaturesAll(col, sites, diagnostics);
  }

  /**
   * An optional piece's windows, or none and one diagnostic when it breaks
   * its contract.
   *
   * @param producer The piece's name.
   * @param level Its construction level.
   * @param diagnostics The list a broken piece is recorded in.
   * @param make The piece's windows.
   * @returns The windows, or none.
   */
  export function guarded(
    producer: string,
    level: number,
    diagnostics: IAutoMovieLoftContract.IDiagnostic[],
    make: IAutoMovieHumanTrunkFeatures.GuardedMake,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkFeaturesGuarded(producer, level, diagnostics, make);
  }
}
