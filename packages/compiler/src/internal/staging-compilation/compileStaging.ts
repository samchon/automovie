import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";

import type { IDrawn } from "./IDrawn";
import type { ILegRead } from "./ILegRead";
import type { IPasses } from "./IPasses";
import { adoptState } from "./adoptState";
import { continueStaging } from "./continueStaging";
import { distinctFindings } from "./distinctFindings";
import { findingsOf } from "./findingsOf";
import { goingOn } from "./goingOn";
import { locateFindings } from "./locateFindings";
import { playStaging } from "./playStaging";
import { readDeclaration } from "./readDeclaration";
import { standStaging } from "./standStaging";
import { tellWorn } from "./tellWorn";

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
  readonly passes: IPasses;
  readonly staging: IAutoMovieStaging;
  readonly continues: IAutoMovieStagedState | null;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;

  /** Whether a declaration is a dressing on the body of another one. Absent, none is. */
  readonly isWornBy?: Parameters<typeof tellWorn>[2];
}): IAutoMovieStagingResult<ICompiled, ICompiled | null> {
  const { passes, isWornBy = (): boolean => false } = props;
  const declared: ReturnType<typeof readDeclaration> = readDeclaration(props);
  if (declared.value === null) return answer(findingsOf(declared), null);
  const { reads: all, rigs } = declared.value;
  const continues: IAutoMovieStagedState | null = adoptState(props.continues, rigs);
  const whole: IAutoMovieResolvedStaging = continueStaging(
    declared.value.staging,
    continues,
  );
  const { id } = whole.staging;
  const played: ReturnType<typeof playStaging> = playStaging(passes, readLeg);
  if (played.success) {
    const { staging } = played.value.timed ?? { staging: whole };
    return answer(
      [
        ...findingsOf(declared),
        ...played.value.findings,
        ...declare(staging, tellWorn(props.staging.bodies, played.value, isWornBy)),
      ],
      played.value,
    );
  }
  const last: IAutoMovieResolvedStaging = played.value?.staging ?? whole;
  const drawn: IDrawn = standStaging(passes, last);
  return answer(
    [
      ...findingsOf(declared),
      // A reading leads its findings to the declaration itself.
      ...(played.value === null
        ? findingsOf(played)
        : declare(last, findingsOf(played))),
      ...declare(last, drawn.findings),
    ],
    drawn,
  );

  /** Read the staging with what is decided. */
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
            ...goingOn(rigs, continues),
          });
    if (again.value === null)
      return { success: false, value: null, errors: findingsOf(again) };
    const staging: IAutoMovieResolvedStaging = continueStaging(
      again.value,
      continues,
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
    if (!reads.success) return { success: false, value: null, errors };
    const value: ILegRead = { staging, reads: reads.value };
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  }
}

/** A motion with its report, and what it was played from. */
type ICompiled = Omit<IDrawn, "findings">;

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
  value: ICompiled | null,
): IAutoMovieStagingResult<ICompiled, ICompiled | null> {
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
