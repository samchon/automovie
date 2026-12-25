import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagedState,
  IAutoMovieStagingContinuation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionChecking, AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

/**
 * Read the state just before the second at which a staging goes on, and what is wrong with
 * the motion or the second that were handed over. Without a state nothing goes before.
 */
export function readJoin(continues: IAutoMovieStagingContinuation | undefined): {
  readonly state: IAutoMovieStagedState | null;
  readonly findings: readonly Finding[];
} {
  if (!continues) return { state: null, findings: [] };
  const { motion, second }: IAutoMovieStagingContinuation = continues;
  const checked = AutoMovieKinematicsMotionChecking.check({ motion });
  const read: IAutoMovieStagingResult<IAutoMovieStagedState, IAutoMovieStagedState | null> =
    checked.success
      ? AutoMovieKinematicsMotionPlaying.state({ motion, second, side: "left" })
      : { success: false, value: null, errors: checked.errors };
  const findings: readonly Finding[] = [
    ...(read.success ? [] : read.errors),
    ...(read.warnings ?? []),
  ];
  return {
    state: read.value,
    findings: findings.map(
      (one: Finding): Finding => ({
        ...one,
        segments: ["continues", ...one.segments],
      }),
    ),
  };
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
