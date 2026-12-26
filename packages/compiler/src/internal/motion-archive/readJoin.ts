import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagedState,
  IAutoMovieStagingContinuation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

/**
 * Read the state just before the second at which a staging goes on, and what is wrong with
 * the second that was handed over. Without a state nothing goes before.
 *
 * The form of the motion was tested where it was written or loaded.
 */
export function readJoin(continues: IAutoMovieStagingContinuation | undefined): {
  readonly state: IAutoMovieStagedState | null;
  readonly findings: readonly Finding[];
} {
  if (!continues) return { state: null, findings: [] };
  const { motion, second }: IAutoMovieStagingContinuation = continues;
  const read: IAutoMovieStagingResult<IAutoMovieStagedState, IAutoMovieStagedState> =
    AutoMovieKinematicsMotionPlaying.state({ motion, second, side: "left" });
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
