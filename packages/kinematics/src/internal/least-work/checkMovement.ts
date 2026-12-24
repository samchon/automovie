import type { IAutoMovieResolvedViolation, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import { chooseSpans } from "./chooseSpans";
import { findRequirements } from "./findRequirements";
import { readClearances } from "./readClearances";
import { readSupports } from "./readSupports";

/** Find what a movement does not meet, and choose what is solved to mend it. */
export function checkMovement(
  props: AutoMovieKinematicsBaseChecking.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> {
  const supports: IAutoMovieStagingResult<IFindings> = readSupports(props);
  if (!supports.success) return supports;
  const found: readonly IFindings[] = [readClearances(props), findRequirements(props), supports.value];
  const violations: readonly IFinding[] = found
    .flatMap((one: IFindings): readonly IFinding[] => one.violations)
    .sort((a: IFinding, b: IFinding): number => a.interval.start - b.interval.start || a.statement - b.statement);
  const spans = chooseSpans(props, violations);
  if (!spans.success) return spans;
  return {
    success: true,
    value: {
      violations: violations.map(({ of, statement, bodies, interval, worst, remains }: IFinding): IAutoMovieResolvedViolation => ({
        of, statement, bodies, interval, worst, remains,
      })),
      holds: found.flatMap((one: IFindings): readonly AutoMovieKinematicsBaseChecking.IHold[] => one.holds),
      untested: found.flatMap((one: IFindings): readonly AutoMovieKinematicsBaseChecking.IUntested[] => one.untested),
      spans: spans.value,
    },
  };
}
