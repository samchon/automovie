import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";

import type { IDrawn } from "./IDrawn";
import type { ILegRead } from "./ILegRead";
import type { IPasses } from "./IPasses";
import { addressKey } from "./addressKey";
import { continueStaging } from "./continueStaging";
import { distinctFindings } from "./distinctFindings";
import { failedStatements } from "./failedStatements";
import { findingsOf } from "./findingsOf";
import { locateFindings } from "./locateFindings";
import { muteStatement } from "./muteStatement";
import { playStaging } from "./playStaging";
import { readDeclaration } from "./readDeclaration";
import { silenceStatements } from "./silenceStatements";
import { standStaging } from "./standStaging";

/**
 * Compile one staging: read it, and play as much of it as can be played.
 *
 * When it cannot be played whole, the statements that stand in the way are left out, and it is
 * tried again. Each time one goes at least, so the work ends, at the latest with bodies that stand
 * where they begin. So whatever is declared, a staging that can be read has a motion. Everything
 * that was left out or went otherwise than declared is told at its place beside it.
 *
 * What is decided while it is played is read into it, so each reading has numbers of its own. What
 * was left out once is left out of each of them.
 */
export function compileStaging(props: {
  readonly passes: IPasses;
  readonly staging: IAutoMovieStaging;
  readonly continues: IAutoMovieStagedState | null;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;
}): IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null> {
  const { passes, continues } = props;
  const declared: ReturnType<typeof readDeclaration> = readDeclaration(props);
  if (declared.value === null) return answer(findingsOf(declared), null);
  const { reads: all, rigs } = declared.value;
  const whole: IAutoMovieResolvedStaging = continueStaging(
    declared.value.staging,
    continues,
  );
  const { id } = whole.staging;
  const told: IPasses.IFinding[] = [...findingsOf(declared)];

  /** Statements that are left out because the staging could not be played with them, by `addressKey`. */
  const failed: Set<string> = new Set();
  /** Those without which a reading that failed can be made. */
  let unread: readonly string[] = [];
  for (;;) {
    const played: ReturnType<typeof playStaging> = playStaging(passes, readLeg);
    if (played.success)
      return answer([...told, ...played.value.findings], played.value.compilation);
    const staging: IAutoMovieResolvedStaging = played.value?.staging ??
      playable(whole);
    // A reading leads its findings to the declaration itself.
    told.push(
      ...(played.value === null ? findingsOf(played) : declare(staging, findingsOf(played))),
    );
    const more: readonly string[] = played.value === null
      ? unread
      : failedStatements(staging, played.errors);
    more.forEach((name) => failed.add(name));
    if (more.length > 0) continue;
    const drawn: IDrawn = standStaging(passes, staging);
    return answer(
      [...told, ...declare(staging, drawn.findings)],
      drawn.compilation,
    );
  }

  /** Read the staging with what is decided, without what is left out. */
  function readLeg(
    decided: readonly IAutoMovieResolvedDecision[],
  ): IAutoMovieStagingResult<ILegRead, ILegRead | null> {
    const again: IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null> =
      decided.length === 0
        ? { success: true, value: whole }
        : passes.readStaging(`${id}/${decided.length}`, {
            staging: props.staging,
            rigs,
            decided,
          });
    if (again.value === null) {
      unread = failedStatements(playable(whole), []);
      return { success: false, value: null, errors: findingsOf(again) };
    }
    const staging: IAutoMovieResolvedStaging = playable(
      continueStaging(again.value, continues),
    );
    const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> =
      staging === declared.value!.staging
        ? { success: true, value: all }
        : locateFindings(
            staging,
            staging.statements,
            passes.findReads(`${id}/${decided.length}/played`, { staging }),
          );
    const errors: readonly IPasses.IFinding[] = [
      ...findingsOf(again),
      ...declare(staging, findingsOf(reads)),
    ];
    if (!reads.success) {
      unread = failedStatements(staging, reads.errors);
      return { success: false, value: null, errors };
    }
    const value: ILegRead = { staging, reads: reads.value };
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  }

  function playable(
    staging: IAutoMovieResolvedStaging,
  ): IAutoMovieResolvedStaging {
    // A frame that leaves out no statement is one of the movement that is played.
    const plain: IAutoMovieResolvedStaging = silenceStatements(
      staging,
      new Set(),
    );
    if (failed.size === 0) return plain;
    return {
      ...plain,
      statements: plain.statements.map(
        (one) => (failed.has(addressKey(one.address)) ? muteStatement(one) : one),
      ),
    };
  }
}

/** Lead findings from their places in a text that was read to those in the declaration. */
function declare(
  staging: IAutoMovieResolvedStaging,
  findings: readonly IPasses.IFinding[],
): readonly IPasses.IFinding[] {
  return findings.map((finding) => ({
    ...finding,
    segments: AutoMovieKinematicsStagingReading.locate({
      staging,
      segments: finding.segments,
    }),
  }));
}

/** The motion, if there is one, with everything that is to be said about it. */
function answer(
  all: readonly IPasses.IFinding[],
  value: IAutoMovieStagingCompilation | null,
): IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null> {
  const findings: readonly IPasses.IFinding[] = distinctFindings(all);
  const errors: readonly IPasses.IFinding[] = findings.filter(
    ({ severity }) => severity === "error",
  );
  const warnings: readonly IPasses.IFinding[] = findings.filter(
    ({ severity }) => severity !== "error",
  );
  const beside = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0 && value !== null
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
