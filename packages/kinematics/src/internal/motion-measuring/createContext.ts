import type { IAutoMovieMotionInterval } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import { statementInterval } from "../least-work/statementInterval";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IMeasureContext } from "./IMeasureContext";
import { addEventCuts } from "./addEventCuts";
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
 * @param weigh Weighs the links of each rig for whoever asks beside these measures.
 * @param statementAt Occurrence lookup shared across readings of the same staging.
 * @param holderAt Reuse the occurrence already resolved for an active load.
 */
export function createContext(
  { staging, schedule, motion, tracks = [] }: Pick<IMeasureContext, "staging" | "schedule" | "motion"> & Partial<Pick<IMeasureContext, "tracks">>,
  laid: IMeasureContext["laid"],
  weigh: NonNullable<IMeasureContext["weigh"]> = prepareWeights(),
  statementAt: IMeasureContext["statementAt"] = prepareStatementNumbers(staging),
  holderAt?: (relation: number) => number,
): IMeasureContext {
  // A coordinate trace reads its own curves without walking the placements
  // of other bodies or collecting the forces acting on them.
  let pieces: IMeasureContext["pieces"] | undefined;
  let influences: IMeasureContext["influences"] | undefined;
  let prepare: IMeasureContext["prepareSolids"];
  return {
    staging,
    weigh,
    bearings: new WeakMap(),
    eventCuts: addEventCuts.prepare(),
    selectBodies: prepareFrameReaders(motion, laid, weigh),
    prepareSolids: (props, temporary) => {
      prepare ??= AutoMoviePhysicsClearancePreparing.prepareSelections();
      return prepare(props, temporary);
    },
    schedule,
    motion,
    get pieces() {
      pieces ??= viewPieces(staging, motion, statementAt, holderAt);
      return pieces;
    },
    tracks,
    laid,
    statementAt,
    relationAt: prepareRelationAt(motion, statementAt, holderAt),
    get influences() {
      influences ??= listInfluences(staging, schedule);
      return influences;
    },
  };
}

/** Collect applied forces only for readers that ask for them. */
function listInfluences(
  staging: IMeasureContext["staging"],
  schedule: IMeasureContext["schedule"],
): IMeasureContext["influences"] {
  const influences: IMeasureContext["influences"][number][] = [];
  for (const one of staging.statements) {
    if (one.statement.type !== "influence") continue;
    const during: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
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
  return influences;
}
