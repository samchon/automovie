import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsStagingPlaying, AutoMovieKinematicsStagingReporting } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { cubeModel, saloonModel } from "../../test/saloonRooms";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";

const sample = (of: string, rate: number) => ({
  type: "coordinate-sampling" as const,
  coordinate: { body: "door", of },
  seconds: Array.from({ length: rate + 1 }, (_, i) => i / rate),
  sampleRate: rate,
  drift: { substeps: 1 },
});

function stage(report: NonNullable<IAutoMovieStaging["report"]>): IAutoMovieStaging {
  return {
    type: "staging", id: "doors", report,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    bodies: [{
      id: "door", fixed: true, rig: { type: "reference", target: "part-model", id: "saloon" },
      start: { in: { type: "world" }, place: {
        position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      } },
    }],
    statements: [{ type: "instant", id: "finish", at: { type: "second", second: 1 } }],
    end: { type: "instant", id: "finish" },
  };
}

describe("public sampling of a part model", () => {
  test.each([8, 16])("prepares a control only for the first requested sample at %i Hz", (rate) => {
    using assembled = vi.spyOn(AutoMovieGeometryModel, "assemblePart");
    using played = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play");
    using measured = vi.spyOn(AutoMovieKinematicsStagingReporting, "report");
    let bindings = 0;
    const counts = () => [assembled.mock.calls.length, played.mock.calls.length, measured.mock.calls.length, bindings];
    const session = createSession({}, {
      ...productionServices,
      staging(registry, host) {
        return productionServices.staging(registry, {
          ...host,
          openPartModelQueries(target) {
            const queries = host.openPartModelQueries(target);
            return {
              ...queries,
              compile(context, key, mass) {
                if (mass === "omit") ++bindings;
                return queries.compile(context, key, mass);
              },
            };
          },
        });
      },
    });
    try {
      const asks = [sample("left", rate), sample("right", rate)];
      const first = stage(asks);
      assert.ok(session.database.submit("", [saloonModel(), cubeModel("other", 0.1), first]).success);
      const view = session.open("");
      const key = { staging: first.id };
      assert.deepEqual(counts(), [0, 0, 0, 0]);
      const motion = view.staging.motion(key);
      assert.ok(motion.success);
      const cold = counts();
      const report = view.staging.report(key);
      assert.ok(report.success);
      assert.deepEqual(report.value.asked, asks);
      assert.deepEqual(report.value.samples?.map((row) => row.drift?.evaluatedSubframes), [rate, rate]);
      const full = counts();
      assert.ok(session.database.submit("", { update: [cubeModel("other", 0.8)] }).success);
      assert.deepEqual(view.staging.report(key), report);
      assert.deepEqual(view.staging.motion(key), motion);
      // Pure-animator rig reading compiles the part model once with `mass: "omit"`, and
      // `report` reuses that same cached omitted-mass assembly (`assembled === 1`).
      assert.deepEqual([cold, full, counts()], [[1, 1, 0, 1], [1, 1, 1, 2], [1, 1, 1, 2]]);
    } finally {
      session.database.close();
    }
  });

  test.each([8, 16])("keeps authored indices and reuses playback at %i Hz", (rate) => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    const count = (part: string) => runs.filter((name) => name === "stagingCompilation." + part).length;
    const left = sample("left", rate);
    const right = sample("right", rate);
    const first = stage(["near", left, right]);
    assert.ok(compiler.replace([saloonModel(), first]).success);
    const key = { staging: first.id };
    const plain = compiler.staging.compile({ ...key, demand: { report: false } });
    assert.ok(plain.success, JSON.stringify(plain.success ? [] : plain.errors));
    assert.deepEqual(plain.value.report.asked, first.report);
    assert.equal(plain.value.report.samples, undefined);
    assert.deepEqual([count("played"), count("report")], [1, 0]);
    const checked = compiler.staging.report(key);
    assert.ok(checked.success);
    assert.deepEqual(checked.value.asked, first.report);
    assert.deepEqual(checked.value.samples?.map(({ request, drift }) =>
      [request, drift?.maxDrift, drift?.evaluatedSubframes]), [[1, 0, rate], [2, 0, rate]]);
    assert.deepEqual(compiler.staging.compile(key).value?.report, checked.value);
    assert.deepEqual([count("played"), count("report")], [1, 1]);
    assert.ok(compiler.update(stage([right])).success);
    const changed = compiler.staging.report(key);
    assert.ok(changed.success);
    assert.deepEqual(changed.value.asked, [right]);
    assert.deepEqual(changed.value.samples?.map(({ request }) => request), [0]);
    assert.deepEqual([count("played"), count("report")], [1, 2]);
    assert.ok(compiler.update(first).success);
    assert.deepEqual(compiler.staging.report(key), checked);
    assert.equal(count("played"), 1);
    using fresh = new AutoMovieCompiler();
    assert.ok(fresh.replace([saloonModel()]).success);
    assert.deepEqual(fresh.staging.report({ staging: first }), checked);
  });

  test("refuses private names without dropping their neighbours or moving a contact finding", () => {
    using compiler = new AutoMovieCompiler();
    const staging = stage([
      sample("leftSwing", 8), sample("right", 8), sample("missing", 8),
      { type: "contact-sampling", statement: 99, seconds: [0, 1], maxDistance: 0.1 },
      sample("left", 8),
    ]);
    assert.ok(compiler.replace([saloonModel(), staging]).success);
    const key = { staging: staging.id };
    const plain = compiler.staging.compile({ ...key, demand: { report: false } });
    assert.ok(plain.success);
    assert.deepEqual(plain.value.report.asked, staging.report);
    const answer = compiler.staging.compile(key);
    assert.ok(!answer.success && answer.value);
    assert.deepEqual(answer.value.motion, plain.value.motion);
    assert.deepEqual(answer.value.report.asked, staging.report);
    assert.deepEqual(answer.errors.map((e) => [e.kind, "segments" in e && e.segments, e.value]), [
      ["reference", ["report", 0, "coordinate", "of"], "leftSwing"],
      ["reference", ["report", 2, "coordinate", "of"], "missing"],
    ]);
    assert.deepEqual(answer.value.report.samples?.map(({ request, drift }) =>
      [request, drift?.evaluatedSubframes]), [[1, 8], [3, undefined], [4, 8]]);
    assert.ok(answer.warnings?.some((e) => "segments" in e && e.segments[0] === "report" && e.segments[1] === 3));
    const standalone = compiler.staging.report(key);
    assert.ok(!standalone.success);
    assert.deepEqual(standalone.value, answer.value.report);
    assert.deepEqual(standalone.errors, answer.errors);
  });
});
