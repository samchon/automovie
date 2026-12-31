import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { distinctFindings } from "../internal/finding-placing/distinctFindings";
import { findingsOf } from "../internal/finding-placing/findingsOf";
import { locateFindings } from "../internal/finding-placing/locateFindings";
import * as locateStatementModule from "../internal/finding-placing/locateStatement";
import { stagingFinding } from "../internal/finding-placing/stagingFinding";
import type { IPasses } from "../internal/leg-solving/IPasses";

/** Write findings on a staging and place them at what they speak of. */
export namespace AutoMovieKinematicsFindingPlacing {
  /** Everything that an answer says of itself, whether it brings a value or not. */
  export function read(
    answer: IAutoMovieStagingResult<unknown, unknown>,
  ): readonly IPasses.IFinding[] {
    return findingsOf(answer);
  }

  /** Each finding once, in the order in which it was told first. */
  export function distinct(
    findings: readonly IPasses.IFinding[],
  ): readonly IPasses.IFinding[] {
    return distinctFindings(findings);
  }

  /**
   * Lead the findings of a service to where the author wrote their statements.
   *
   * A service knows a statement by its number among the resolved ones. An author reads the place
   * in the declaration, where groups and cycles hold statements of their own. Warnings are led
   * there like errors, also those beside a value.
   *
   * @param statements The statements in the numbers that the service was given.
   */
  export function locate<Value, Fallback>(
    staging: IAutoMovieResolvedStaging,
    statements: readonly IAutoMovieResolvedStatement[],
    answer: IAutoMovieStagingResult<Value, Fallback>,
  ): IAutoMovieStagingResult<Value, Fallback> {
    return locateFindings(staging, statements, answer);
  }

  /**
   * Find where the author wrote a statement, as the steps from the staging to it.
   *
   * All passes of a cycle have one place, because they were written once.
   */
  export function locateStatement(
    statements: readonly IAutoMovieStagingStatement[],
    address: IAutoMovieStagingAddress,
  ): readonly (string | number)[] {
    return locateStatementModule.locateStatement(statements, address);
  }

  /** One finding of the compilation at a place of the staging. */
  export function write(
    finding: Pick<
      IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
      "kind" | "segments" | "value" | "expected" | "reason" | "fix"
    > &
      Partial<Pick<IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>, "severity">>,
  ): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
    return stagingFinding(finding);
  }
}
