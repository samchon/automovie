import type { IAutoMovieMotionInterval } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "./IMeasureContext";
import { frameParts } from "./frameParts";
import { nameStatement } from "./nameStatement";
import { prepareFrameReaders } from "./prepareFrameReaders";
import { prepareRelationAt } from "./prepareRelationAt";
import { prepareStatementNumbers } from "./prepareStatementNumbers";
import { viewPieces } from "./viewPieces";

/**
 * Put together what every measure of one motion reads.
 *
 * @param laid The motion before its corrections, or `null` when nobody knows it.
 */
export function createContext(
  { staging, schedule, motion, tracks = [] }: Pick<IMeasureContext, "staging" | "schedule" | "motion"> & Partial<Pick<IMeasureContext, "tracks">>,
  laid: IMeasureContext["laid"],
): IMeasureContext {
  const influences: IMeasureContext["influences"][number][] = [];
  for (const one of staging.statements) {
    if (one.statement.type !== "influence") continue;
    const during: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    if (!during || during.start === during.end) continue;
    const bodies: Set<number> = new Set(one.bodies);
    for (const set of one.sets)
      for (const part of set.parts) bodies.add(part.body);
    for (const frame of one.frames)
      for (const part of frameParts(frame))
        if (part.type !== "derived") bodies.add(part.body);
    influences.push({
      name: `force of ${nameStatement(one.address)}`,
      during,
      bodies,
    });
  }
  let prepare: typeof AutoMoviePhysicsClearancePreparing.prepare | undefined;
  const statementAt = prepareStatementNumbers(staging);
  return {
    staging,
    selectBodies: prepareFrameReaders(motion, laid),
    prepareSolids: (props) => {
      prepare ??= AutoMoviePhysicsClearancePreparing.prepareSelections();
      return prepare(props);
    },
    schedule,
    motion,
    pieces: viewPieces(staging, motion, statementAt),
    tracks,
    laid,
    statementAt,
    relationAt: prepareRelationAt(motion, statementAt),
    influences,
  };
}
