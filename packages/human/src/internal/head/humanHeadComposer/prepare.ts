import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type { IAutoMovieHumanEar, IAutoMovieHumanHeadCanonical, IAutoMovieHumanHeadComposer, IAutoMovieHumanHeadLayout, IAutoMovieHumanPair, IAutoMovieViewLoft } from "@automovie/interface";
import { AutoMovieHumanHeadCanonical } from "../../../generation/AutoMovieHumanHeadCanonical";

export function prepare(
  skeleton: IAutoMovieHumanHeadLayout,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  neckBase?: number,
  places?: IAutoMovieHumanHeadComposer.IPlaces,
): IAutoMovieHumanHeadComposer.IBase {
  const canonical: IAutoMovieHumanHeadCanonical.IPrepared =
    AutoMovieHumanHeadCanonical.prepare(skeleton, neckBase, ears, places);
  let mass: IAutoMovieViewLoft.IResult | undefined;
  function loft(): IAutoMovieViewLoft.IResult {
    if (mass === undefined)
      mass = AutoMovieEngineViewLoft.create(canonical.closed().tape.part);
    return mass;
  }
  return {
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
    /*
     * Observe only this preparation's existing raw result, without preparing
     * one.
     */
    get raw(): IAutoMovieViewLoft.IResult | null {
      return mass ?? null;
    },
  };
}
