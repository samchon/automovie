import type {
  IAutoMovieHumanHeadCompiled,
  IAutoMovieHumanHeadCorrections,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadNeck,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { HUMAN_HEAD_LANDMARKS_NONE } from "../../../internal/head/head-landmarks/HUMAN_HEAD_LANDMARKS_NONE";
import { humanHeadLandmarksAtTragion } from "../../../internal/head/head-landmarks/humanHeadLandmarksAtTragion";
import { humanHeadLandmarksCompile } from "../../../internal/head/head-landmarks/humanHeadLandmarksCompile";
import { humanHeadLandmarksLayout } from "../../../internal/head/head-landmarks/humanHeadLandmarksLayout";

/**
 * The head's landmark skeleton. From the neck ring and the public head inputs
 * it places, by their Farkas definitions and published relations, the landmarks
 * of the midline and beside it, and the stations and sizes the other pieces
 * read (`IAutoMovieHumanHeadLayout`), before any skin exists. Public Euclidean
 * chords close in the generating landmark plan; independent source-curve
 * observers check their actual downstream points. The retired radial head pass
 * still accepts its correction record, but is not the production view lane's
 * source or calibration loop.
 */
export namespace AutoMovieHumanHeadLandmarks {
  /**
   * Prepare the prior's original profile and dorsum splines.
   */
  export function compile(
    prior: IAutoMovieHumanHeadPrior.IPrior | undefined = undefined,
  ): IAutoMovieHumanHeadCompiled {
    return humanHeadLandmarksCompile(prior);
  }

  /**
   * No correction: the original definitions' neutral legacy record.
   */
  export const NONE = HUMAN_HEAD_LANDMARKS_NONE;

  /**
   * The person's landmarks, stations and sizes from the neck ring and the
   * inputs, before any view part, loft or skin join is constructed.
   */
  export function layout(
    compiled: IAutoMovieHumanHeadCompiled,
    inputs: Pick<IAutoMovieHumanHeadInputs, "head" | "height" | "sex" | "fat">,
    neck: IAutoMovieHumanHeadNeck,
    scale: number,
    fix: IAutoMovieHumanHeadCorrections | undefined = undefined,
  ): IAutoMovieHumanHeadLayout {
    return humanHeadLandmarksLayout(compiled, inputs, neck, scale, fix);
  }

  /**
   * Place the selected tragion height and retained t-n norm together. The base
   * half-width is the prior's declared t-t construction; the selected drop law
   * must not replace Y after X closed a different chord. Zygion retains its
   * declared share of that same forward depth.
   */
  export function atTragion(
    plan: IAutoMovieHumanHeadLayout,
    height: number,
  ): IAutoMovieHumanHeadLayout {
    return humanHeadLandmarksAtTragion(plan, height);
  }
}
