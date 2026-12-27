import type { IAutoMovieRig, IAutoMovieStagingReportLimit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { openContext } from "../clearance-measuring/openContext";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { reportLimits } from "./reportLimits";

const FREEDOM = { range: { least: -40, most: 40 }, rest: 0 };

/** Two links on a ball that swings no farther than 40 degrees to any side. */
const ARM: IAutoMovieRig = {
  type: "rig", id: "arm", links: ["mount", "hand"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [{
    id: "ball", parent: "mount", child: "hand", frame: TRIAL_ORIGIN,
    motion: { type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: FREEDOM, y: FREEDOM, twist: FREEDOM },
  }],
};

/**
 * What is told of the swing while it goes out and back once: 35 degrees to both sides at a time, which each of
 * them may do alone.
 *
 * @param handed Whether the check has found the miss in the middle.
 */
function tellSwing(end: number, handed: boolean): readonly IAutoMovieStagingReportLimit[] {
  const out: readonly number[] = [0, (4 * 35) / end, -(4 * 35) / end ** 2, 0];
  const { motion, schedule, staging } = playStated({
    end, statements: [], bodies: [{ id: "arm", rig: ARM, fixed: true, values: { "ball.x": out, "ball.y": out } }],
  });
  const found: AutoMovieKinematicsBaseChecking.IViolation = {
    of: { type: "limit", body: "arm", part: "ball", field: "swing", limit: { value: 1, unit: "share" } },
    statement: -1, bodies: Int32Array.of(0), interval: { start: 0.4 * end, end: 0.6 * end }, worst: end / 2, remains: { value: 0.5, unit: "share" },
  };
  return reportLimits({
    context: openContext({ staging, schedule, pieces: viewPieces(staging, motion) }),
    reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), masses: [], wanted: [], held: [],
  }, { untested: [], violations: handed ? [found] : [] }, false).filter(({ limit: { field } }) => field === "swing");
}

test("a miss that the check has found is told where the reading decides nothing", (): void => {
  // The whole swing takes one tolerance of time, so only its ends are read.
  const typesOf = (handed: boolean): readonly string[] => tellSwing(0.001, handed).map(({ answer: { outcome } }) => outcome.type).sort();
  assert.deepEqual(typesOf(false), ["undecided"]);
  assert.deepEqual(typesOf(true), ["nearest", "undecided"]);
});

test("a miss that is read has the reading alone", (): void => {
  const told: readonly IAutoMovieStagingReportLimit[] = tellSwing(1, true);
  assert.deepEqual(told, tellSwing(1, false));
  assert.deepEqual(told.map(({ answer: { outcome } }) => outcome.type), ["nearest"]);
});
