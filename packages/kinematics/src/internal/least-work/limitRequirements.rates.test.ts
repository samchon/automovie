import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { prepareCheck } from "./prepareCheck";
import { prepareJoints } from "./prepareJoints";

test.each([8, 16])("the speed and acceleration checks share %i short reversals and retain both extrema", (count) => {
  const interval = { start: 0, end: count / 128 };
  const { staging, seconds } = stateBodies({
    bodies: [{ rig: drawChain("axis", [{ length: 1, freedom: { speed: 500, acceleration: 10000 } }]) }],
    instants: { start: 0, last: interval.end },
    statements: [],
  });
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const schedule = { seconds, phases: [], missed: [] };
  const prepared = prepareCheck({ staging, reads, schedule });
  // A 56 degree rest-to-rest cubic in 1/128 s has a midpoint speed
  // of 10,752 degrees/s and opposite endpoint accelerations of 5,505,024 degrees/s².
  const pieces: IAutoMovieResolvedPieces[] = [{
    body: 0, holder: -1, place: null, attitude: null, still: Float64Array.of(0), interval,
    coordinates: [{
      kind: "scalar", width: 1,
      times: Float64Array.from({ length: count + 1 }, (_, i) => i / 128),
      coefficients: Float64Array.from(Array.from({ length: count }, (_, i) => i % 2
        ? [56, 0, -2752512, 234881024]
        : [0, 0, 2752512, -234881024]).flat()),
    }],
  }];
  let visits: number = 0;
  const own = () => { ++visits; return pieces; };
  const joints = prepareJoints(own, 0);
  const props = { staging, reads, schedule, pieces, interval, masses: [], clearances: [], wanted: [], last: null };
  for (const field of ["speed", "acceleration"] as const) {
    const entry = prepared.rigs[0]!.find(({ requirement: { of } }) => of.type === "limit" && of.field === field)!;
    const result = entry.requirement.test({ props, pieces: own, joints }, interval, () => null);
    assert.equal(result.missing, null);
    assert.ok(result.faults.length > 0);
    assert.equal(result.parts?.length, count);
    for (const [i, part] of result.parts!.entries()) {
      const raw = part.range!.raw;
      assert.deepEqual([raw.least, raw.greatest], field === "acceleration"
        ? [-5505024, 5505024] : i % 2 ? [-10752, 0] : [0, 10752]);
      assert.ok(part.faults.length > 0);
    }
  }
  assert.equal(visits, 1);
});
