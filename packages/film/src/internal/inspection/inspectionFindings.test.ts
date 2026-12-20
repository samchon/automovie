import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectionFindings } from "./inspectionFindings";

const request: IAutoMovieCompilerFilm.ICheck = {
  check: "visibility", subject: { type: "shot-key", shotId: "stage" }, target: "lead",
  interval: [1, 2], representation: "proxy", grid: { origin: 0, rate: { numerator: 24, denominator: 1 } },
};

test("retains sample locations and skips scoped exceptions without changing the verdict", (): void => {
  const samples: IAutoMovieCompilerFilm.ISample[] = (["passed", "excepted", "violated", "undecided"] as const)
    .map((result, index) => ({ result, filmSecond: 1 + index / 24, productionSecond: null, blocker: "wall",
      origin: { type: "frame", index: 24 + index }, sweep: null }));
  const rows = inspectionFindings(request, { type: "sampled" }, samples, []);
  assert.deepEqual(rows.map((row) => [row.kind, row.segments, row.location]), [
    ["framing", ["samples", 2], { subject: "lead", filmTime: 1 + 2 / 24 }],
    ["uncertain", ["samples", 3], { subject: "lead", filmTime: 1 + 3 / 24 }],
  ]);
});

test("attaches a continuous clearance witness to the shape and its exact interval", (): void => {
  const verdict = { type: "violation", representation: "proxy", witness: { filmTime: 1.625 } } as const;
  const domain = { start: 1.5, end: 1.75 };
  const rows = inspectionFindings({ ...request, check: "clearance", grid: null }, verdict, [], [
    { verdict, shapes: ["camera", "hand"], domain },
  ]);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0]?.value, { shapes: ["camera", "hand"], domain });
  assert.deepEqual(rows[0]?.location, verdict.witness);
  assert.equal(rows[0]?.kind, "clearance");
  assert.deepEqual(rows[0]?.verdict, verdict);
});
