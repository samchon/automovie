import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { compileStagingMotion } from "./compileStagingMotion";
import { reportPlayed } from "./reportPlayed";

/**
 * Compile one staging: read it, and play as much of it as can be played.
 *
 * It is played once. What cannot be played is left out where it stands, and everything else goes on.
 * Where nothing at all comes out, the bodies stand where they begin. So whatever is declared, a staging
 * that can be read has a motion. Everything that was left out or went otherwise than declared is told at
 * its place beside it.
 *
 * What is decided while it is played is read into it, so each reading has numbers of its own.
 */
export function compileStaging(props: {
  readonly passes: AutoMovieKinematicsStepPlaying.IPasses;
  readonly staging: IAutoMovieStaging;
  readonly continues: IAutoMovieStagedState | null;
  readonly demand?: IAutoMovieStagingDemand;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    options?: AutoMovieCompilerRigReading.IOptions,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;

  /** Optional post-play inspection hook returning additional findings over the played staging. */
  readonly inspect?: (played: {
    readonly bodies: readonly IAutoMovieStagingBody[];
    readonly motion: IAutoMovieStagedMotion;
    readonly timed: AutoMovieKinematicsStepPlaying.IDrawn["timed"];
  }) => readonly AutoMovieKinematicsStepPlaying.IFinding[];
}): IAutoMovieStagingResult<ICompiled, ICompiled | null> {
  const played = compileStagingMotion(props);
  if (played.value === null)
    return answer(AutoMovieKinematicsFindingPlacing.read(played), null);
  const { motion, timed, reportBasis } = played.value;
  const baseFindings: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    AutoMovieKinematicsFindingPlacing.read(played);
  if (props.demand?.report === false) {
    const staging = reportBasis.type === "played"
      ? reportBasis.timed.staging
      : reportBasis.staging;
    return answer(baseFindings, {
      compilation: {
        motion,
        report: AutoMovieKinematicsStepPlaying.untested(staging, motion),
      },
      ...(timed === undefined ? {} : { timed }),
    });
  }
  const reported = reportPlayed(props.passes, played.value);
  return answer([...baseFindings, ...reported.findings], {
    compilation: {
      motion,
      report: reported.report,
    },
    ...(timed === undefined ? {} : { timed }),
  });
}

/** A motion with its report, and what it was played from. */
type ICompiled = Omit<AutoMovieKinematicsStepPlaying.IDrawn, "findings">;

/** The motion, if there is one, with everything that is to be said about it. */
function answer(
  all: readonly AutoMovieKinematicsStepPlaying.IFinding[],
  value: ICompiled | null,
): IAutoMovieStagingResult<ICompiled, ICompiled | null> {
  const findings: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    AutoMovieKinematicsFindingPlacing.distinct(all);
  const errors: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    findings.filter(({ severity }) => severity === "error");
  const warnings: readonly AutoMovieKinematicsStepPlaying.IFinding[] =
    findings.filter(({ severity }) => severity !== "error");
  const beside = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0 && value !== null
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
