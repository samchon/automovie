import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadNeckBaseTrial,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanHeadNeckScalars,
  IAutoMovieResult,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { humanHeadNeckBaseTrialCreate } from "../../../internal/head/head-neck-base-trial/humanHeadNeckBaseTrialCreate";
import { humanHeadNeckBaseTrialPrepareNative } from "../../../internal/head/head-neck-base-trial/humanHeadNeckBaseTrialPrepareNative";

/** A complete radius-dependent original neck trial, before any emitted curve or loft. */
export namespace AutoMovieHumanHeadNeckBaseTrial {
  /**
   * Reuse only identical binary64 theta readings of this immutable template.
   * Fixed native-piece intervals use the engine's unchanged K/2K nodes;
   * variable height/site/preimage intervals are evaluated without retention.
   * No world radius, station, height, side phase or frame enters this map.
   * Its size is bounded by the fixed source-piece intervals' GL8 K=4/8 nodes,
   * and it is released with this one base solve.
   */
  export function prepareNative(
    template: IAutoMovieViewSection.ISection,
    work?: IAutoMovieHumanHeadNeckCurves.IWork,
  ): IAutoMovieHumanHeadNeckBaseTrial.IPolar {
    return humanHeadNeckBaseTrialPrepareNative(template, work);
  }

  /**
   * ISO 8559-1 3.1.7 identifies an anterior trapezius border, not a fixed
   * polar angle. IEEE's 2021 Landmarking for Product Development report,
   * Table 5 and section 4.21, uses an AP-depth quarter as a manual starting
   * location together with greatest width and the neck/shoulder inflection.
   * Here the posterior quarter-depth plane is a declared caliper proxy;
   * its posterior orientation is an authoring choice, not the report's
   * specified direction or a measured clinical landmark. Actual greatest
   * width, ridge anatomy and whole path still require observation.
   * The plane intersects this same native family at the public side height.
   * No f1 tape residual, reference coordinate or finished curve chooses it.
   */
  export function create(
    input: IAutoMovieHumanHeadNeckCurves.IInputs,
    family: IAutoMovieHumanHeadNeckScalars.IOutput,
    template: IAutoMovieViewSection.ISection,
    extents: IAutoMovieHumanHeadNeckCurves.ISupportExtents,
    base: number,
    work?: IAutoMovieHumanHeadNeckCurves.IWork,
    sharedPolar?: IAutoMovieHumanHeadNeckBaseTrial.IPolar,
  ): IAutoMovieResult<IAutoMovieHumanHeadNeckBaseTrial.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadNeckBaseTrialCreate(
      input,
      family,
      template,
      extents,
      base,
      work,
      sharedPolar,
    );
  }
}
