import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedState,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsWayLaying } from "../../services/AutoMovieKinematicsWayLaying";
import type { IPasses } from "../leg-solving/IPasses";
import { continueStaging } from "../staging-playing/continueStaging";
import type { IWay } from "../way-playing/IWay";
import { acceptStaged } from "./acceptStaged";
import { bindPasses } from "./bindPasses";

/**
 * Lay the ways of a staging, and give the first one with its rise and what is told of the bodies that it follows.
 *
 * @param continues The state of an earlier motion from which the staging goes on.
 */
export function layFirstWay(declared: IAutoMovieStaging, continues: IAutoMovieStagedState | null = null): {
  readonly staging: IAutoMovieResolvedStaging;
  readonly way: IWay;
  /** Metres from its begin up to its end. */
  readonly rise: number;
  readonly told: readonly IPasses.IFinding[];
} {
  const told: IPasses.IFinding[] = [];
  const passes: IPasses = {
    ...bindPasses(),
    tell: (finding) => {
      if (finding.segments.includes("onto")) told.push(finding);
    },
  };
  const opened = acceptStaged(AutoMovieKinematicsStagingOpening.read({
    passes, staging: declared, continues,
    rig: () => { throw new Error("Every body states its rig in place."); },
  }));
  const staging = continueStaging(opened.staging, continues);
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const way: IWay = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes, staging, reads }))[0]!;
  assert.ok(way.laid !== null, "the way is laid");
  const { place } = way.laid;
  const [from, to] = [0, 1].map((at): number => {
    const values: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, at, at === 0 ? "right" : "left", values);
    return values[1]!;
  });
  return { staging, way, rise: to! - from!, told };
}
