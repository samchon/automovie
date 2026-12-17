import type {
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadNeck,
  IAutoMovieHumanNeckPrior,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { humanNeckSourceEven } from "../../neck/neck-source/humanNeckSourceEven";
import { humanNeckSourceMean } from "../../neck/neck-source/humanNeckSourceMean";
import { humanNeckSourcePerimeter } from "../../neck/neck-source/humanNeckSourcePerimeter";
import { humanNeckSourcePoint } from "../../neck/neck-source/humanNeckSourcePoint";

/**
 * Resolve neck girth, neck-base girth, sex covariate, and C7 registration into
 * calibration-space harmonic section rows using an injected neck prior record.
 *
 * Mathematical and anatomical basis:
 * - Girths interpolate log-linearly from `neckBase.girth` (row 0) to `neck`
 *   (top row) (`Derived` log-linear taper).
 * - Cross-sectional aspect ratio `depth / width` follows the injected
 *   log-linear regression `exp(level + sex * s + gain * log(tape))` (`ESTIMATE`
 *   prior regression table), while absolute width closes the projected XZ
 *   Fourier ring perimeter exactly to each layer's target girth (`Derived`).
 * - Rigid anteroposterior translation aligns the top row's posterior cervicale
 *   point (phase `pi`) exactly with `inputs.neckBase.cervicaleOrigin * scale`
 *   (`Derived` rigid registration), preserving relative harmonic shape and
 *   posterior slope secant.
 *
 * Provisional status: projected XZ perimeter closure and 4-row empirical
 * harmonic priors remain interim until ISO 8559-1 infrathyroid cross-section
 * laws replace them.
 */
export function buildHumanNeckSource(
  inputs: Pick<IAutoMovieHumanHeadInputs, "neck" | "neckBase" | "sex">,
  scale: number,
  prior: IAutoMovieHumanNeckPrior.IPrior,
): IAutoMovieHumanNeckSource.IOutput {
  if (scale <= 0 || inputs.neck <= 0 || inputs.neckBase.girth <= 0)
    throw new Error(
      "A neck source needs positive tapes and a positive calibration scale",
    );
  if (prior.rings.length < 2)
    throw new Error("A neck prior requires at least two vertical ring layers");
  if (!Number.isInteger(prior.order) || prior.order < 4)
    throw new Error("A neck prior perimeter integration order must be >= 4");

  const last: number = prior.rings.length - 1;

  function logTapeAt(k: number): number {
    return (
      (1 - k / last) * Math.log(inputs.neckBase.girth) +
      (k / last) * Math.log(inputs.neck)
    );
  }

  function regressionSize(
    s: IAutoMovieHumanNeckPrior.ISize,
    k: number,
  ): number {
    return (
      scale *
      Math.exp(s.level[k]! + s.sex[k]! * inputs.sex + s.gain[k]! * logTapeAt(k))
    );
  }

  const aspect: number =
    regressionSize(prior.depth, last) / regressionSize(prior.width, last);
  const meanTop: number =
    inputs.neckBase.cervicaleHeight * scale -
    scale * humanNeckSourceEven(prior.rings[last]!.y, Math.PI);

  const rows: IAutoMovieHumanNeckSource.IRow[] = prior.rings.map(
    (
      ring: IAutoMovieHumanNeckPrior.IRing,
      k: number,
    ): IAutoMovieHumanNeckSource.IRow => {
      const width: number =
        (scale * Math.exp(logTapeAt(k))) /
        humanNeckSourcePerimeter(ring, aspect, prior.order);
      return {
        ring,
        origin: [
          (prior.place.level[k]! + prior.place.sex[k]! * inputs.sex) * scale,
          meanTop + prior.drop[k]! * scale,
          0,
        ],
        width,
        depth: aspect * width,
        scale,
      };
    },
  );

  const top: IAutoMovieHumanNeckSource.IRow = rows[last]!;
  const priorPosterior: [number, number, number] = humanNeckSourcePoint(
    top,
    Math.PI,
  );
  const previous: [number, number, number] = humanNeckSourcePoint(
    rows[last - 1]!,
    Math.PI,
  );
  const dy: number = priorPosterior[1] - previous[1];
  if (dy === 0)
    throw new Error(
      "The neck's authored posterior endpoint has no height secant",
    );

  const cervicaleX: number = inputs.neckBase.cervicaleOrigin * scale;
  const translationX: number = cervicaleX - priorPosterior[0];
  for (const row of rows) row.origin[0] += translationX;

  const centre: [number, number, number] = humanNeckSourceMean(top);
  const posterior: [number, number, number] = humanNeckSourcePoint(
    top,
    Math.PI,
  );
  const registration: NonNullable<IAutoMovieHumanHeadNeck["registration"]> = {
    priorCervicaleX: priorPosterior[0],
    cervicaleX,
    mappedCervicaleX: posterior[0],
    translationX,
  };
  return {
    rows,
    scale,
    order: prior.order,
    samples: prior.samples,
    bottom: humanNeckSourceMean(rows[0]!),
    registration,
    head: {
      level: centre[1],
      x: centre[0],
      radius: (inputs.neck * scale) / (2 * Math.PI),
      back: posterior[0],
      backLevel: posterior[1],
      backSlope: (priorPosterior[0] - previous[0]) / dy,
      registration,
    },
  };
}
