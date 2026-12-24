import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingContinuation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import { distinctFindings } from "./distinctFindings";
import { findingsOf } from "./findingsOf";
import { locateFindings } from "./locateFindings";
import { muteFailed } from "./muteFailed";
import { omitMissing } from "./omitMissing";
import { playStaging } from "./playStaging";
import { readDeclaration } from "./readDeclaration";
import { stagingFinding } from "./stagingFinding";

/**
 * Compile one staging: read it, and play as much of it as can be played.
 *
 * What the engine does not calculate yet is left out first. When the rest cannot be played, the
 * statements that stand in the way go too, and it is tried again. Each time one goes at least, so
 * the work ends, at the latest with bodies that stand where they begin. Everything that was left
 * out or went otherwise than declared is told at its place beside the motion.
 */
export function compileStaging(props: {
  readonly passes: IPasses;
  readonly staging: IAutoMovieStaging;
  readonly continues: IAutoMovieStagingContinuation | null;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;
}): IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null> {
  const { passes, continues } = props;
  const read: ReturnType<typeof readDeclaration> = readDeclaration(props);
  if (read.value === null) return answer(findingsOf(read), null);
  const { staging, reads } = read.value;
  const { staging: calculated, findings: omitted } = omitMissing(staging);
  const later: IPasses.IFinding[] = [...omitted];
  if (continues !== null)
    later.unshift(
      stagingFinding({
        kind: "uncalculated",
        segments: [],
        value: continues.second,
        expected: "A staging that begins at stated places",
        reason: "The engine does not take over the state of an earlier motion yet. Every body begins at its own start.",
        fix: "Give every body a start.",
      }),
    );

  let compilation: IAutoMovieStagingCompilation | null = null;
  for (let tried: IAutoMovieResolvedStaging | null = calculated; tried !== null; ) {
    const known: IAutoMovieStagingResult<IAutoMovieResolvedReads> =
      tried === staging
        ? { success: true, value: reads }
        : locateFindings(tried, tried.statements, passes.findReads(`${staging.staging.id}/played`, { staging: tried }));
    const played: ReturnType<typeof playStaging> = known.success ? playStaging(passes, tried, known.value) : known;
    if (played.success) {
      later.push(...played.value.findings);
      compilation = played.value.compilation;
      break;
    }
    later.push(...played.errors);
    tried = muteFailed(tried, played.errors);
  }
  // The reading tells its own findings at the declaration already.
  const located: readonly IPasses.IFinding[] = later.map((finding) => ({
    ...finding,
    segments: AutoMovieKinematicsStagingReading.locate({ staging, segments: finding.segments }),
  }));
  return answer([...findingsOf(read), ...located], compilation);
}

/** The motion, if there is one, with everything that is to be said about it. */
function answer(
  all: readonly IPasses.IFinding[],
  value: IAutoMovieStagingCompilation | null,
): IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null> {
  const findings: readonly IPasses.IFinding[] = distinctFindings(all);
  const errors: readonly IPasses.IFinding[] = findings.filter(({ severity }) => severity === "error");
  const warnings: readonly IPasses.IFinding[] = findings.filter(({ severity }) => severity !== "error");
  const beside = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0 && value !== null
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
