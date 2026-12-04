import type { IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadNeckCurves, IAutoMovieHumanHeadNeckLayout } from "@automovie/interface";
import { AutoMovieHumanHeadLandmarks } from "../../../generation/AutoMovieHumanHeadLandmarks";
import { AutoMovieHumanHeadNeckCurves } from "../../../generation/AutoMovieHumanHeadNeckCurves";

export function define(
  input: IAutoMovieHumanHeadLayout,
  bottom: number | undefined,
  spacing: number,
  tragion?: number,
): IAutoMovieHumanHeadNeckLayout.IOutput {
  const started: number = performance.now();
  const placed: IAutoMovieHumanHeadLayout =
    tragion === undefined
      ? input
      : AutoMovieHumanHeadLandmarks.atTragion(input, tragion);
  const placementDone: number = performance.now();
  const neckWork: IAutoMovieHumanHeadNeckCurves.IWork = {
    normalSection: 0,
    normalAdmission: 0,
    normalMetric: 0,
    normalTrials: 0,
    baseSolve: 0,
    baseMeasurements: 0,
    baseFixedQueries: 0,
    baseRadiusQueries: 0,
    baseAffineEvaluations: 0,
    baseNativeEvaluations: 0,
    baseNativeReused: 0,
  };
  const definition: IAutoMovieHumanHeadNeckCurves.IDefinition | null =
    placed.neck.base === undefined
      ? null
      : AutoMovieHumanHeadNeckCurves.define(
          {
            neck: placed.neck,
            base: placed.neck.base,
            bottom: bottom ?? placed.y0,
            menton: placed.menton,
            cranialCentre: placed.centre,
            tragion: placed.landmarks.tragion[1],
            crown: placed.vertex,
            spacing,
          },
          neckWork,
        );
  return {
    layout: placed,
    definition,
    milliseconds: {
      placement: placementDone - started,
      neckOriginal: performance.now() - placementDone,
      neckWork: placed.neck.base === undefined ? null : neckWork,
    },
  };
}
