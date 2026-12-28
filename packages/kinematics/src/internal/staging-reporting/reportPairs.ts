import type { IAutoMovieStagingReportPair } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { collectPairFindings } from "./collectPairFindings";
import { joinPairs } from "./joinPairs";

/**
 * Tell which bodies came too near to each other, which touch as they are stated to, which could
 * not be decided and of which nobody looked at the distance.
 *
 * Every two bodies that exist at one time are a pair, and each body with itself. Two that both
 * never move are left out, because nothing in the staging changes them. What a pair has to
 * keep changes with time, so the time is cut wherever that can change, and each part is read
 * for itself.
 *
 * What the last check has read of a pair is taken from there. A stated touch is read here,
 * because the check does not keep when it begins and ends.
 *
 * @param near Whether pairs are told that came near and kept their distance all the same.
 *   Then every pair is read here, up to that distance.
 * @param measured What the last check read of the same movement.
 * @param clearanceFindings Optional collector receiving typed clearance proof/read findings.
 */
export function reportPairs(
  context: IMeasureContext,
  near: boolean,
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
  clearanceFindings?: StagedFinding[],
): readonly IAutoMovieStagingReportPair[] {
  const { staging } = context;
  const { time } = staging.staging.tolerance;
  const { findings, passages } = collectPairFindings(context, near, measured, clearanceFindings);
  return joinPairs([...findings, ...passages], time).map(
    ({ a, b, interval, least, outcome, part, statement, worst }) => ({
      a: staging.bodies[a]!.id,
      b: staging.bodies[b]!.id,
      meeting: statement < 0 ? null : staging.statements[statement]!.address,
      least: least === null ? null : { value: least, unit: "m" },
      answer: { interval, part, outcome, worst },
    }),
  );
}
