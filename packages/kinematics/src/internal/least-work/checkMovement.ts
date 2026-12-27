import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ICubicEvidence } from "./ICubicEvidence";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import { chooseSpans } from "./chooseSpans";
import { findRequirements } from "./findRequirements";
import { keepAnswers } from "./keepAnswers";
import { prepareCheck } from "./prepareCheck";
import { prepareHeldReads } from "./prepareHeldReads";
import { readClearances } from "./readClearances";
import { readSupports } from "./readSupports";

/** Find what a movement does not meet, and choose what is solved to mend it. */
export function checkMovement(
  given: AutoMovieKinematicsBaseChecking.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> {
  const props: AutoMovieKinematicsBaseChecking.IProps = given.prepared === undefined
    ? { ...given, prepared: prepareCheck(given) }
    : given;
  const keep = keepAnswers(props);
  const held: ReturnType<typeof prepareHeldReads> = prepareHeldReads(props);
  const supports: IAutoMovieStagingResult<readonly IFindings[]> = readSupports(
    props,
    keep,
    held,
  );
  if (!supports.success) return supports;
  const requirements: readonly IFindings[] = findRequirements(props, keep, held);
  const clearances: readonly IFindings[] = [readClearances(props)];
  const found: readonly IFindings[] = [
    ...clearances,
    ...requirements,
    ...supports.value,
  ];
  const violations: readonly IFinding[] = found
    .flatMap((one: IFindings): readonly IFinding[] => one.violations)
    .sort((a: IFinding, b: IFinding): number => a.interval.start - b.interval.start || a.statement - b.statement);
  const spans = chooseSpans(props, violations);
  if (!spans.success) return spans;
  const ranges: Set<ICubicEvidence> = new Set();
  for (const { parts } of requirements)
    for (const { range } of parts ?? []) if (range !== undefined) ranges.add(range);
  return {
    success: true,
    value: {
      violations: violations.map(
        (
          { of, statement, bodies, interval, worst, remains, against, certain }: IFinding,
        ): AutoMovieKinematicsBaseChecking.IViolation => ({
          of,
          statement,
          bodies,
          interval,
          worst,
          remains,
          ...(against === undefined ? {} : { against }),
          ...(certain === undefined ? {} : { certain }),
        }),
      ),
      untested: found.flatMap(
        (
          one: IFindings,
        ): readonly AutoMovieKinematicsBaseChecking.IUntested[] => one.untested,
      ),
      spans: spans.value,
      ranges: [...ranges],
      answers: { requirements, supports: supports.value, clearances },
    },
  };
}
