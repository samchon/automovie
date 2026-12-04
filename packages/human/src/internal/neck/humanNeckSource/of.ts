import type { IAutoMovieHumanHeadInputs, IAutoMovieHumanHeadNeck, IAutoMovieHumanNeckPrior, IAutoMovieHumanNeckSource } from "@automovie/interface";
import { AutoMovieHumanNeckPrior } from "../../../generation/AutoMovieHumanNeckPrior";

import { point } from "./point";
import { even } from "./even";
import { odd } from "./odd";

export function of(
  inputs: Pick<IAutoMovieHumanHeadInputs, "neck" | "neckBase" | "sex">,
  scale: number,
): IAutoMovieHumanNeckSource.IOutput {
  if (scale <= 0 || inputs.neck <= 0 || inputs.neckBase.girth <= 0)
    throw new Error(
      "A neck source needs positive tapes and a positive calibration scale",
    );
  const last: number = AutoMovieHumanNeckPrior.PRIOR.rings.length - 1;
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
    size(AutoMovieHumanNeckPrior.PRIOR.depth, last) /
    size(AutoMovieHumanNeckPrior.PRIOR.width, last);
  const meanTop: number =
    inputs.neckBase.cervicaleHeight * scale -
    scale * even(AutoMovieHumanNeckPrior.PRIOR.rings[last]!.y, Math.PI);
  const rows: IAutoMovieHumanNeckSource.IRow[] =
    AutoMovieHumanNeckPrior.PRIOR.rings.map(
      (
        ring: IAutoMovieHumanNeckPrior.IRing,
        k: number,
      ): IAutoMovieHumanNeckSource.IRow => {
        const width: number =
          (scale * Math.exp(logs(k))) /
          perimeter(ring, aspect, AutoMovieHumanNeckPrior.PRIOR.order);
        return {
          ring,
          origin: [
            (AutoMovieHumanNeckPrior.PRIOR.place.level[k]! +
              AutoMovieHumanNeckPrior.PRIOR.place.sex[k]! * inputs.sex) *
              scale,
            meanTop + AutoMovieHumanNeckPrior.PRIOR.drop[k]! * scale,
            0,
          ],
          width,
          depth: aspect * width,
          scale,
        };
      },
    );
  const top: IAutoMovieHumanNeckSource.IRow = rows[last]!;
  const priorPosterior: [number, number, number] = point(top, Math.PI);
  const previous: [number, number, number] = point(rows[last - 1]!, Math.PI);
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
  const posterior: [number, number, number] = point(top, Math.PI);
  const registration: NonNullable<IAutoMovieHumanHeadNeck["registration"]> = {
    priorCervicaleX: priorPosterior[0],
    cervicaleX,
    mappedCervicaleX: posterior[0],
    translationX,
  };
  return {
    rows,
    scale,
    order: AutoMovieHumanNeckPrior.PRIOR.order,
    samples: AutoMovieHumanNeckPrior.PRIOR.samples,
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

/*
 * Exact full-period mean of the authored harmonics, calibration mm.
 */
function mean(row: IAutoMovieHumanNeckSource.IRow): [number, number, number] {
  return [
    row.origin[0] + row.depth * row.ring.x[0]!,
    row.origin[1] + row.scale * row.ring.y[0]!,
    row.origin[2],
  ];
}

/*
 * Retained XZ polygon normalization; it is not the nonplanar row's 3D length.
 */
function perimeter(
  ring: IAutoMovieHumanNeckPrior.IRing,
  aspect: number,
  order: number,
): number {
  let sum: number = 0;
  let previous: [number, number] = [aspect * even(ring.x, 0), odd(ring.z, 0)];
  for (let j: number = 1; j <= order; j++) {
    const phase: number = (2 * Math.PI * j) / order;
    const next: [number, number] = [
      aspect * even(ring.x, phase),
      odd(ring.z, phase),
    ];
    sum += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
    previous = next;
  }
  return sum;
}
