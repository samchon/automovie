import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsStepPlaying } from "@automovie/kinematics";

import { playStagingMotion } from "./playStagingMotion";
import { reportPlayed } from "./reportPlayed";

/**
 * Work out the movement of a staging from one decision to the next, write and judge it.
 *
 * The movement is judged once, as a whole, so the report speaks of what is played.
 * When `demand.report === false`, report generation and pre-correction motion synthesis
 * are skipped and an untested report placeholder stands beside the motion.
 *
 * @param read Reads the staging with what is decided.
 * @param demand Optional consumer demand narrowing horizon, outputs, or report.
 * @returns The motion with its findings at their places in the declaration. Beside a failure stands
 *   the reading in whose places its errors speak, or `null` without one.
 */
export function playStaging(
  services: AutoMovieKinematicsStepPlaying.IPasses,
  read: (
    decided: readonly IAutoMovieResolvedDecision[],
  ) => IAutoMovieStagingResult<
    AutoMovieKinematicsStepPlaying.ILegRead,
    AutoMovieKinematicsStepPlaying.ILegRead | null
  >,
  demand?: IAutoMovieStagingDemand,
): IAutoMovieStagingResult<
  AutoMovieKinematicsStepPlaying.IDrawn,
  AutoMovieKinematicsStepPlaying.ILegRead | null
> {
  const played = playStagingMotion(services, read, demand);
  if (!played.success) return played;
  const { motion, timed, findings } = played.value;
  if (demand?.report === false) {
    return {
      success: true,
      value: {
        compilation: {
          motion,
          report: AutoMovieKinematicsStepPlaying.untested(
            timed!.staging,
            motion,
          ),
        },
        timed,
        findings,
      },
    };
  }
  const reported = reportPlayed(services, played.value);
  return {
    success: true,
    value: {
      compilation: {
        motion,
        report: reported.report,
      },
      timed,
      findings: [...findings, ...reported.findings],
    },
  };
}
