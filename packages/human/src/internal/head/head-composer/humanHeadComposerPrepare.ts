import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadCanonical,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieResult,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { humanHeadCanonicalPrepare } from "../head-canonical/humanHeadCanonicalPrepare";

/**
 * Prepare the canonical mass and neck before any regional source is
 * requested.
 */
export function humanHeadComposerPrepare(
  skeleton: IAutoMovieHumanHeadLayout,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  neckBase?: number,
  places?: IAutoMovieHumanHeadComposer.IPlaces,
): IAutoMovieResult<IAutoMovieHumanHeadComposer.IBase, IAutoMovieGeometryError, null> {
  const prepared = humanHeadCanonicalPrepare(skeleton, neckBase, ears, places);
  if (!prepared.success) return prepared;
  const canonical = prepared.value;
  let mass: IAutoMovieViewLoft.IResult | undefined;
  function loft(): IAutoMovieViewLoft.IResult {
    if (mass === undefined)
      mass = AutoMovieGeometryViewLoft.create(canonical.closed().tape.part);
    return mass;
  }
  const value: IAutoMovieHumanHeadComposer.IBase = {
    layout: canonical.layout,
    guides: canonical.guides,
    guideCurves: canonical.curves,
    preparationMilliseconds: canonical.preparationMilliseconds,
    lower: canonical.lower,
    lowerSource: canonical.lowerSource,
    tapeInvariant: canonical.tapeInvariant,
    loft,
    neck: canonical.layout.neck.curves ?? null,
    diagnostics: canonical.curves.diagnostics,
    get closureAttempt(): IAutoMovieHumanHeadCanonical.IClosureAttempt {
      return canonical.closureAttempt;
    },
    get calibrated(): boolean {
      return canonical.result !== null;
    },
    get calibration(): IAutoMovieHumanHeadCanonical.IOutput | null {
      return canonical.result;
    },
    closed: canonical.closed,
    /**
     * Observe only this preparation's existing raw result, without preparing
     * one.
     */
    get raw(): IAutoMovieViewLoft.IResult | null {
      return mass ?? null;
    },
  };
  return { success: true, value };
}
