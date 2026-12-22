import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { analyticHuman } from "../../internal/test/motions/analyticHuman";
import { heldPose, humanPerformer, motionSession, readPerformance } from "../../internal/test/motions/humanPerformance";
import { captureFigures } from "./captureFigures";

test("display uses the performer's polygon without demanding masses or joint efforts", () => {
  const compiler = motionSession();
  const location = { file: "packages/motions/src/executable/cases/captureFigures.test.ts", line: 11, column: 3 };
  const performer = humanPerformer(location, "a", [heldPose("wait", 1)]);
  assert.ok(performer.source.type === "spawn");
  const body = analyticHuman({ id: "drawing", location, massKg: null, segmentMasses: null });
  const performance: IAutoMovieMotionPerformance = {
    type: "performance", id: "hold", location,
    performers: [{ ...performer, source: { ...performer.source, subject: body } }],
  };
  const prepared = compiler.motion.author.prepare(performance, { polygon: ["a"] });
  assert.ok(prepared.success, prepared.success ? "" : JSON.stringify(prepared.errors));
  const reader = prepared.value;
  const input = { name: "hold", times: [{ time: 0, label: "start" }] };
  const capture = captureFigures(compiler, reader, new Map([["a", body]]), input);
  assert.deepEqual(capture.times, input.times);
  const figure = capture.performers[0]!;
  assert.equal(figure.id, "a");
  assert.equal(figure.body.id, body.id);
  assert.ok(figure.body.bones.length > 0);
  assert.equal("profile" in figure.body, false);
  for (const time of [0.75, 0, 0.75])
    assert.deepEqual(figure.pose(time).posed, readPerformance(reader, time).performers[0]!.polygon);

  const missing = analyticHuman({ id: "missing", location, observations: [] });
  const incomplete = captureFigures(compiler, reader, new Map([["a", missing]]), {
    ...input, verdicts: [{ name: "prior", passed: false, detail: "original finding" }],
  });
  assert.equal(incomplete.performers.length, 0);
  assert.deepEqual(incomplete.verdicts?.map((row) => row.detail), ["original finding", "a.polygonBind"]);
  assert.ok(incomplete.diagnostics?.some((row) => row.severity === "error"));
});
