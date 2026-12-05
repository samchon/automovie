import type { IAutoMovieHumanHeadInputs, IAutoMovieHumanHeadNeck, IAutoMovieHumanNeckPrior, IAutoMovieHumanNeckSource } from "@automovie/interface";
import { HUMAN_NECK_PRIOR_PRIOR } from "../neck-prior/HUMAN_NECK_PRIOR_PRIOR";
import { humanNeckSourceEven } from "./humanNeckSourceEven";
import { humanNeckSourceOdd } from "./humanNeckSourceOdd";
import { humanNeckSourcePoint } from "./humanNeckSourcePoint";


/**
 * Resolve world inputs into their one calibration-space source definition.
 *
 * @evidence contracts/common.md#principled-implementation Preserves log-interpolated intrinsic sizes and harmonic shapes, closes posterior phase pi at public C7 height and rigidly registers the local prior at the common body-frame C7 X. The intrinsic two-point secant is evaluated before translation and no curve is fitted.
 * @evidence contracts/common.md#clear-and-simple-design Produces descriptors and placement numbers only; a separate consumer may construct the old trunk's temporary chain.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts The old projected perimeter remains explicitly interim; no emitted chain, mesh, sampled ray or anatomical-site compensation determines the head frame.
 * @evidence contracts/common.md#meaningful-documentation States world-to-calibration conversion, local-to-common rigid registration, both C7 estimates and the distinction between generating placement and actual skin/tape geometry.
 * @evidence contracts/performance.md#efficient-algorithms A bounded four-row normalization and two analytic phase reads replace constructing a periodic chain merely to recover its inputs.
 * @evidence contracts/performance.md#reuse-equivalent-work One returned record supplies both consumers in the production definition.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Descriptor arrays are caller-owned and retain only immutable prior rows; no global body or source cache is added.
 */
export function humanNeckSourceOf(
  inputs: Pick<IAutoMovieHumanHeadInputs, "neck" | "neckBase" | "sex">,
  scale: number,
): IAutoMovieHumanNeckSource.IOutput {
  if (scale <= 0 || inputs.neck <= 0 || inputs.neckBase.girth <= 0)
    throw new Error(
      "A neck source needs positive tapes and a positive calibration scale",
    );
  const last: number = HUMAN_NECK_PRIOR_PRIOR.rings.length - 1;
  function logs(k: number): number {
    return (
      (1 - k / last) * Math.log(inputs.neckBase.girth) +
      (k / last) * Math.log(inputs.neck)
    );
  }
  function size(s: IAutoMovieHumanNeckPrior.ISize, k: number): number {
    return (
      scale *
      Math.exp(s.level[k]! + s.sex[k]! * inputs.sex + s.gain[k]! * logs(k))
    );
  }
  const aspect: number =
    size(HUMAN_NECK_PRIOR_PRIOR.depth, last) /
    size(HUMAN_NECK_PRIOR_PRIOR.width, last);
  const meanTop: number =
    inputs.neckBase.cervicaleHeight * scale -
    scale * humanNeckSourceEven(HUMAN_NECK_PRIOR_PRIOR.rings[last]!.y, Math.PI);
  const rows: IAutoMovieHumanNeckSource.IRow[] =
    HUMAN_NECK_PRIOR_PRIOR.rings.map(
      (
        ring: IAutoMovieHumanNeckPrior.IRing,
        k: number,
      ): IAutoMovieHumanNeckSource.IRow => {
        const width: number =
          (scale * Math.exp(logs(k))) /
          perimeter(ring, aspect, HUMAN_NECK_PRIOR_PRIOR.order);
        return {
          ring,
          origin: [
            (HUMAN_NECK_PRIOR_PRIOR.place.level[k]! +
              HUMAN_NECK_PRIOR_PRIOR.place.sex[k]! * inputs.sex) *
              scale,
            meanTop + HUMAN_NECK_PRIOR_PRIOR.drop[k]! * scale,
            0,
          ],
          width,
          depth: aspect * width,
          scale,
        };
      },
    );
  const top: IAutoMovieHumanNeckSource.IRow = rows[last]!;
  const priorPosterior: [number, number, number] = humanNeckSourcePoint(top, Math.PI);
  const previous: [number, number, number] = humanNeckSourcePoint(rows[last - 1]!, Math.PI);
  const dy: number = priorPosterior[1] - previous[1];
  if (dy === 0 || Math.abs(dy) === Infinity)
    throw new Error(
      "The neck's authored posterior endpoint has no height secant",
    );
  const cervicaleX: number = inputs.neckBase.cervicaleOrigin * scale;
  const translationX: number = cervicaleX - priorPosterior[0];
  if (
    ![cervicaleX, translationX].every(
      (value: number): boolean => Math.abs(value) !== Infinity,
    )
  )
    throw new Error("The local neck prior has no common C7 frame map");

  // One rigid generating-frame map registers the local prior before any

  // curve, head or joint consumes it. Relative shape and the intrinsic

  // posterior secant are evaluated in the unchanged local prior frame.
  for (const row of rows) row.origin[0] += translationX;
  const centre: [number, number, number] = mean(top);
  const posterior: [number, number, number] = humanNeckSourcePoint(top, Math.PI);
  const registration: NonNullable<IAutoMovieHumanHeadNeck["registration"]> = {
    priorCervicaleX: priorPosterior[0],
    cervicaleX,
    mappedCervicaleX: posterior[0],
    translationX,
  };
  return {
    rows,
    scale,
    order: HUMAN_NECK_PRIOR_PRIOR.order,
    samples: HUMAN_NECK_PRIOR_PRIOR.samples,
    bottom: mean(rows[0]!),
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

/**
 * Exact full-period mean of the authored harmonics, calibration mm.
 */
function mean(row: IAutoMovieHumanNeckSource.IRow): [number, number, number] {
  return [
    row.origin[0] + row.depth * row.ring.x[0]!,
    row.origin[1] + row.scale * row.ring.y[0]!,
    row.origin[2],
  ];
}

/**
 * Retained XZ polygon normalization; it is not the nonplanar row's 3D length.
 */
function perimeter(
  ring: IAutoMovieHumanNeckPrior.IRing,
  aspect: number,
  order: number,
): number {
  let sum: number = 0;
  let previous: [number, number] = [aspect * humanNeckSourceEven(ring.x, 0), humanNeckSourceOdd(ring.z, 0)];
  for (let j: number = 1; j <= order; j++) {
    const phase: number = (2 * Math.PI * j) / order;
    const next: [number, number] = [
      aspect * humanNeckSourceEven(ring.x, phase),
      humanNeckSourceOdd(ring.z, phase),
    ];
    sum += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
    previous = next;
  }
  return sum;
}
