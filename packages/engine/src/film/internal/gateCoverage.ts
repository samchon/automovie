import type {
  IAutoMovieEnginePerformShotGateContext,
  IAutoMoviePerformShotCoverageJob,
} from "@automovie/interface";
import {
  IAutoMovieBlockingCoverage,
  IAutoMovieCamera,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describeInvalidValue } from "../../validation/internal/describeInvalidValue";
import { AutoMovieEngineFilm } from "../AutoMovieEngineFilm";
import type { IGateCoverageUsable } from "./IGateCoverageUsable";
import { validatePerformShotFraming } from "./validatePerformShotFraming";

/*
 * Gate the blocking's coverage intents against the elected live camera.
 */
export function gateCoverage(
  context: IAutoMovieEnginePerformShotGateContext,
  liveCamera: string | null,
  coverage: readonly IAutoMovieBlockingCoverage[],
): IAutoMoviePerformShotCoverageJob[] {
  const jobs: IAutoMoviePerformShotCoverageJob[] = [];
  const covered: Map<string, number> = new Map();
  coverage.forEach(
    (intent: IAutoMovieBlockingCoverage, index: number): void => {
      const path: string = `$blocking.coverage[${index}]`;
      const camera: IAutoMovieCamera | undefined =
        context.staged.scene.cameras.find(
          (candidate: IAutoMovieCamera): boolean =>
            candidate.id === intent.camera,
        );
      if (camera === undefined)
        context.out.push(
          "type",
          `${path}.camera`,
          `a coverage camera must be a staged camera, but "${describeInvalidValue(intent.camera)}" is not`,
          intent.camera,
        );
      else if (intent.camera === liveCamera)
        context.out.push(
          "type",
          `${path}.camera`,
          `coverage plays ANOTHER angle of the beat, but "${describeInvalidValue(intent.camera)}" is already this shot's live camera`,
          intent.camera,
        );
      const first: number | undefined = covered.get(intent.camera);
      if (first !== undefined)
        context.out.push(
          "type",
          `${path}.camera`,
          `coverage camera id "${describeInvalidValue(intent.camera)}" is duplicated; first declared at $blocking.coverage[${first}].camera`,
          intent.camera,
        );
      else covered.set(intent.camera, index);
      const usable: IGateCoverageUsable = validatePerformShotFraming(
        context.out,
        path,
        intent.framing,
        intent.move,
      );
      const subject: IAutoMovieVector3 | null = AutoMovieEngineFilm.resolvePerformShotTarget(
        context,
        {
          target: intent.on,
          path: `${path}.on`,
          label: "coverage target",
          subject: "a coverage subject",
          seconds: 0,
          formationsFramed: true,
        },
      );
      if (
        camera !== undefined &&
        intent.camera !== liveCamera &&
        first === undefined &&
        usable.framed &&
        usable.moved &&
        subject !== null
      )
        jobs.push({ intent, camera });
    },
  );
  return jobs;
}
