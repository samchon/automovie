import type { IAutoMovieStagingResult, IAutoMovieWorkObserver } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ICubicEvidence } from "./ICubicEvidence";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import { chooseSpans } from "./chooseSpans";
import { findRequirements } from "./findRequirements";
import { keepAnswers } from "./keepAnswers";
import { prepareCheck } from "./prepareCheck";
import { prepareHeldReads } from "./prepareHeldReads";
import { prepareWantedPlaces } from "./prepareWantedPlaces";
import { readClearances } from "./readClearances";
import { readSupports } from "./readSupports";

/**
 * Find what a movement does not meet, and choose what is solved to mend it.
 *
 * @param work Charged before the tests of this look. It changes no answer.
 */
export function checkMovement(
  given: AutoMovieKinematicsBaseChecking.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> {
  const props: AutoMovieKinematicsBaseChecking.IProps = given.prepared === undefined
    ? { ...given, prepared: prepareCheck(given) }
    : given;
  const wantedOf = prepareWantedPlaces(props);
  const keep = keepAnswers(props, wantedOf);
  const held: ReturnType<typeof prepareHeldReads> = prepareHeldReads(props);
  const supports: IAutoMovieStagingResult<readonly IFindings[]> =
    props.skipSupports === true
      ? { success: true, value: [] }
      : readSupports(props, keep, held, work);
  if (!supports.success) return supports;
  let publish: (() => void) | undefined;
  const requirements: readonly IFindings[] = findRequirements(
    props,
    keep,
    held,
    (save) => { publish = save; },
    wantedOf,
    work,
  );
  // This evidence describes these pieces only. Every proposed correction
  // comes back through measurement and gets its own set, even on the same graph.
  const separated = new Set<number>();
  const clearances: readonly IFindings[] = [readClearances(props, separated)];
  const found: readonly IFindings[] = [
    ...clearances,
    ...requirements,
    ...supports.value,
  ];
  const violations: readonly IFinding[] = found
    .flatMap((one: IFindings): readonly IFinding[] => one.violations)
    .sort((a: IFinding, b: IFinding): number => a.interval.start - b.interval.start || a.statement - b.statement);
  const spans = chooseSpans(props, violations, separated);
  if (!spans.success) return spans;
  // Both bounds read the same pieces, even when only one had a miss and
  // had to read them again. Keep one position series per coordinate.
  const ranges: ICubicEvidence[] = [];
  let previous: ICubicEvidence | undefined;
  for (const { parts } of requirements) {
    const first = parts?.[0]?.range;
    if (first === undefined) continue;
    if (
      first.order === 0 &&
      previous?.body === first.body &&
      previous.coordinate === first.coordinate
    )
      continue;
    if (first.order === 0) previous = first;
    for (const { range } of parts!) if (range !== undefined) ranges.push(range);
  }
  const value: AutoMovieKinematicsBaseChecking.IChecked = {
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
      (one: IFindings): readonly AutoMovieKinematicsBaseChecking.IUntested[] => one.untested,
    ),
    spans: spans.value,
    ranges,
    answers: { requirements, supports: supports.value, clearances },
  };
  publish?.();
  return { success: true, value };
}
