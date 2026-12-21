import type { IAutoMovieCompilerMotion, IAutoMovieMotionPerformance as Performance, IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";
import { program } from "./internal/test/program";

const { location } = program("stage");
function rest(id: string, seconds: number, sway = 0): Performance.IAction {
  return {
    id, location,
    program: {
      ...program("pause"),
      parameters: [
        { type: "human", name: "actor" },
        { type: "seconds", name: "hold", clock: "duration", minimum: 0.05, maximum: 2 },
      ],
      commands: [{
        type: "compose", id: "play", location, input: "actor", law: {
          type: "human", timing: { type: "input" },
          base: { type: "input", operation: "stand", name: "stance" }, parts: [], policy: {},
        },
      }],
      outputs: ["play"],
    },
    bindings: [
      { type: "seconds", name: "hold", value: seconds },
      { type: "human", name: "actor", performer: "actor", binding: {
        timing: { phases: [{ name: "wait", length: seconds, fixed: true }] },
        operands: { stance: { type: "stand", props: { sway } } },
      } },
    ],
  };
}

function scene(...actions: Performance.IAction[]): Performance {
  return {
    type: "performance", id: "scene", location,
    performers: [{ id: "actor", location, actions, source: { type: "spawn", subject: box(), frame: {
      position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } } }],
  };
}

test("keep reached parameter evidence and independent diagnostics after a dropped action", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const after = rest("after", 1);
    const invalid = scene(rest("before", 1), rest("middle", 3), after, {
      ...rest("dependent", 1), overlay: "middle",
    });
    const report = compiler.motion.diagnose(invalid);
    if (!report.success) assert.fail(JSON.stringify(report.errors));
    assert.deepEqual(report.value.map((row) => [row.action, row.outcome.success]), [
      ["before", true], ["middle", false], ["after", true], ["dependent", false],
    ]);
    const reason = report.value[1]!.findings[0]!;
    assert.deepEqual([reason.performer, reason.act, reason.instance, reason.axis, reason.value],
      ["actor", "pause", 2, "hold", 3]);
    assert.deepEqual(reason.feasible, { kind: "range", minimum: 0.05, maximum: 2, unit: "s" });
    assert.deepEqual(reason.segments, ["performers", 0, "actions", 1, "bindings", 0, "value"]);
    assert.ok(reason.sources.length);
    const dependent = report.value[3]!.outcome;
    assert.ok(!dependent.success && dependent.errors[0]!.firstDroppedAction === "middle");
    const failed = compiler.motion.prepare(invalid);
    assert.ok(!failed.success);
    const issue = failed.errors[0]!;
    assert.deepEqual(issue.location, { subject: "actor", act: "pause", instance: 2, filmTime: 1 });
    assert.deepEqual(issue.segments.slice(0, 4), ["performers", 0, "actions", 1]);
    assert.ok(issue.fix.length);
    assert.ok(compiler.motion.diagnose(scene(rest("fixed", 2))).success);
  } finally {
    compiler.close();
  }
});

test("diagnose preserves authored clocks and traces blocked joins to the original refusal", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const join = (id: string, action: string): Performance.IAction => ({
      ...rest(id, 1), at: { type: "join", after: [{ performer: "actor", action }] },
    });
    const invalid = scene(rest("opening", 1), rest("bad", 3), join("needs-bad", "bad"),
      join("transitive", "needs-bad"), { ...rest("absolute", 1), at: 7 },
      { ...rest("needs-transitive", 1), overlay: "transitive" },
      join("missing", "absent"), rest("another-bad", -1), rest("final", 1));
    const report = compiler.motion.diagnose(invalid);
    if (!report.success) assert.fail(JSON.stringify(report.errors));
    assert.deepEqual(report.value.map((row) => [row.ordinal, row.status]), [
      [0, "admitted"], [1, "infeasible"], [2, "blocked"], [3, "blocked"], [4, "admitted"],
      [5, "blocked"], [6, "unresolved"], [7, "infeasible"], [8, "admitted"],
    ]);
    for (const ordinal of [2, 3, 5]) {
      const row: IAutoMovieCompilerMotion.IOutcome["outcome"] = report.value[ordinal]!.outcome;
      assert.ok(!row.success && row.value === null);
      assert.equal(row.errors[0]!.firstDroppedAction, "bad");
      assert.deepEqual(row.errors[0]!.segments.slice(0, 4), ["performers", 0, "actions", ordinal]);
    }
    assert.equal(report.value[4]!.outcome.value?.entry, 7);
    assert.equal(report.value[8]!.outcome.value?.entry, 8);
    assert.equal(report.value[7]!.findings[0]!.instance, 8);
    assert.ok(!compiler.motion.prepare(invalid).success);
  } finally {
    compiler.close();
  }
});

test("a forward join cannot turn its own implicit back edge into a fresh diagnostic clock", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const invalid = scene({
      ...rest("loop", 1), at: { type: "join", after: [{ performer: "actor", action: "back" }] },
    }, rest("back", 1), { ...rest("outside", 1), at: 4 });
    const report = compiler.motion.diagnose(invalid);
    if (!report.success) assert.fail(JSON.stringify(report.errors));
    assert.deepEqual(report.value.map((row) => row.status), ["unresolved", "blocked", "admitted"]);
    const cycle = report.value[0]!.outcome;
    assert.ok(!cycle.success && cycle.errors.length === 1 && cycle.errors[0]!.kind === "cycle");
    const back = report.value[1]!.outcome;
    assert.ok(!back.success && back.errors[0]!.firstDroppedAction === "loop");
    assert.equal(report.value[2]!.outcome.value?.entry, 4);
    assert.ok(!compiler.motion.prepare(invalid).success);
  } finally {
    compiler.close();
  }
});

test("report duplicate action anchors alongside structural errors and reject negative sway", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const duplicate = compiler.motion.prepare(scene(rest("same", 1), rest("same", 1)));
    assert.ok(!duplicate.success);
    assert.ok(duplicate.errors.some((e) => e.kind === "duplicate"));
    assert.ok(duplicate.errors.some((e) =>
      e.kind === "parameter" && "axis" in e && e.axis === "anchor" && e.value === "same"));
    const invalid = compiler.motion.prepare(scene(rest("first", 1, -0.1)));
    assert.ok(!invalid.success && invalid.errors.some((e) =>
      e.kind === "parameter" && "axis" in e && e.axis === "sway" && e.value === -0.1));
    const quiet = compiler.motion.prepare(scene(rest("quiet", 1, 0.03)));
    assert.ok(quiet.success && !quiet.warnings?.length,
      JSON.stringify(quiet.success ? quiet.warnings : quiet.errors));
    const wide = compiler.motion.prepare(scene(rest("wide", 1, 0.4)));
    assert.ok(wide.success, wide.success ? undefined : JSON.stringify(wide.errors));
    const warning = wide.warnings?.[0];
    assert.ok(warning && warning.domain === "motion" && warning.severity === "warning" &&
      warning.axis === "sway" && warning.value === 0.4 && warning.location?.subject === "actor" &&
      warning.location.point !== undefined);
  } finally {
    compiler.close();
  }
});

test("reuse a refused schedule and publish current evidence until the clock changes", () => {
  const compiler = new AutoMovieCompiler();
  const host = globalThis as IAutoMoviePreparationHost;
  const previous = host.__automovieMotionProgress;
  const placed: string[] = [];
  try {
    host.__automovieMotionProgress = (event) => {
      if (event.type === "action" && event.milliseconds === undefined) placed.push(event.act);
    };
    const invalid = rest("middle", 3);
    const performance = scene(rest("before", 1), invalid, rest("after", 1));
    assert.ok(compiler.add(performance).success);
    const first = compiler.motion.diagnose("scene");
    assert.ok(first.success && first.value[1]!.findings[0]!.value === 3);
    assert.deepEqual(placed.splice(0), ["before", "middle", "after"]);
    assert.deepEqual(compiler.motion.diagnose("scene"), first);
    assert.ok(compiler.add(program("unrelated")).success);
    assert.deepEqual(compiler.motion.diagnose("scene"), first);
    const moved = { ...invalid, location: { ...location, line: 19 } };
    assert.ok(compiler.update(scene(rest("before", 1), moved, rest("after", 1))).success);
    const next = compiler.motion.diagnose("scene");
    assert.ok(next.success && next.value[1]!.findings[0]!.value === 3);
    assert.notDeepEqual(next.value[1]!.findings[0]!.sources, first.value[1]!.findings[0]!.sources);
    assert.deepEqual(placed, []);
    assert.ok(compiler.update(scene(rest("before", 1), rest("middle", 2), rest("after", 1))).success);
    const repaired = compiler.motion.diagnose("scene");
    assert.ok(repaired.success && repaired.value.every((row) => row.outcome.success));
    assert.deepEqual(placed.splice(0), ["before", "middle", "after"]);
    assert.equal(compiler.motion.extent("scene").value?.end, 4);
    assert.deepEqual(placed.splice(0), ["before", "middle", "after"]);
    assert.ok(compiler.motion.eventWindow("scene", { start: 0, end: 4 }).success);
    assert.deepEqual(placed, []);
  } finally {
    if (previous) host.__automovieMotionProgress = previous;
    else delete host.__automovieMotionProgress;
    compiler.close();
  }
});
