import type {
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import type { IBinding } from "./internal/records/IBinding";
import { productionServices } from "./internal/session/productionServices";
import { box } from "./internal/test/box";
import { guard } from "./internal/test/guard";
import { program } from "./internal/test/program";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function slideProgram(id: string, toX: number, duration: number): IAutoMovieMotionDefinition {
  const base = program(id);
  const { location } = base;
  return {
    ...base,
    parameters: [
      { type: "seconds", name: "start", clock: "film", default: 0 },
      { type: "seconds", name: "end", clock: "film", default: duration },
    ],
    commands: [{
      type: "curve",
      id: "move",
      location,
      start: "start",
      end: "end",
      shape: "linear",
      keys: {
        type: "position",
        channel: { type: "position", entity: id, name: "root", frame: "world" },
        from: { x: 0, y: 0, z: 0 },
        to: { x: toX, y: 0, z: 0 },
      },
    }],
    outputs: ["move"],
  };
}

function twoPerformerScene(bEndX: number, bDuration: number = 1): readonly IAutoMovieDeclaration[] {
  const { location } = program("duo");
  const perf: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "duo",
    location,
    performers: [
      {
        id: "a",
        location,
        source: {
          type: "spawn",
          subject: { type: "reference", target: "model", id: "box", location },
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        },
        actions: [{
          id: "moveA",
          location,
          program: { type: "reference", target: "program", id: "moveA", location },
          bindings: [],
        }],
      },
      {
        id: "b",
        location,
        source: {
          type: "spawn",
          subject: { type: "reference", target: "model", id: "box", location },
          frame: { position: { x: 5, y: 0, z: 0 }, rotation: IDENTITY },
        },
        actions: [{
          id: "moveB",
          location,
          program: { type: "reference", target: "program", id: "moveB", location },
          bindings: [],
        }],
      },
    ],
  };
  return [
    { ...box(1), physics: { mass: 1, material: "rubber" } },
    slideProgram("moveA", 1, 1),
    slideProgram("moveB", bEndX, bDuration),
    perf,
  ];
}

test("editing one performer re-solves no independent sibling and post-prepare readers run zero solves", () => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  try {
    for (const decl of twoPerformerScene(2, 1)) {
      assert.ok(compiler.add(decl).success);
      assert.ok(fresh.add(decl).success);
    }

    const first = compiler.motion.author.prepare("duo");
    assert.ok(first.success, JSON.stringify(first));
    const sample0 = first.value.read({ filmSecond: 0.5 });
    assert.ok(sample0.success);
    const freshFirst = fresh.motion.author.prepare("duo");
    assert.ok(freshFirst.success);
    assert.deepEqual(sample0, freshFirst.value.read({ filmSecond: 0.5 }));

    assert.equal(executions.filter((n) => n === "motion.performanceSolve").length, 1);
    assert.equal(executions.filter((n) => n === "motion.subject").length, 2);
    assert.equal(executions.filter((n) => n === "motion.performerTracks").length, 2);

    // Every downstream reader & demand projection after prepare must run zero solves.
    executions.length = 0;
    const onlyA = compiler.motion.author.prepare("duo", { performers: ["a"] });
    assert.ok(onlyA.success);
    assert.equal(onlyA.value.read({ filmSecond: 0.5 }).value?.performers.length, 1);

    const shapedA = compiler.motion.author.prepare("duo", {
      performers: ["a"],
      shapes: ["a"],
      interval: { start: 0, end: 0.5 },
    });
    assert.ok(shapedA.success);
    const shapedSample = shapedA.value.read({ filmSecond: 0.25 });
    assert.ok(shapedSample.success && shapedSample.value.shapes.length > 0);
    const freshShaped = fresh.motion.author.prepare("duo", {
      performers: ["a"],
      shapes: ["a"],
      interval: { start: 0, end: 0.5 },
    });
    assert.ok(freshShaped.success);
    assert.deepEqual(shapedSample, freshShaped.value.read({ filmSecond: 0.25 }));

    const displayed = compiler.motion.author.prepare("duo", { performers: ["a"], display: ["a"] });
    assert.ok(displayed.success);
    const freshDisplayed = fresh.motion.author.prepare("duo", { performers: ["a"], display: ["a"] });
    assert.ok(freshDisplayed.success);
    assert.deepEqual(displayed.value.read({ filmSecond: 0.25 }), freshDisplayed.value.read({ filmSecond: 0.25 }));

    const recorded = compiler.motion.query.record("duo", [{ numerator: 4, denominator: 1 }]);
    assert.ok(recorded.success);

    const audited = compiler.motion.audit.check("duo", { numerator: 4, denominator: 1 });
    assert.ok(audited.success);

    const bounded = compiler.motion.query.boundWindow({
      performance: "duo",
      performer: "a",
      interval: { start: 0, end: 1 },
    });
    assert.ok(bounded.success);

    const played = compiler.motion.query.playbackWindow({
      performance: "duo",
      performer: "a",
      interval: { start: 0, end: 0.5 },
    });
    assert.ok(played.success);

    const shapedWin = compiler.motion.query.shapeWindow({
      performance: "duo",
      performer: "a",
      interval: { start: 0, end: 0.5 },
    });
    assert.ok(shapedWin.success);

    const ext = compiler.motion.query.extent("duo");
    assert.ok(ext.success);
    const diag = compiler.motion.audit.diagnose("duo");
    assert.ok(diag.success);

    for (const query of ["motion.performanceSolve", "motion.performerTracks", "motion.subject", "motion.clockFacts"]) {
      assert.equal(executions.filter((n) => n === query).length, 0, `${query} unexpectedly re-executed`);
    }

    // Edit performer B's program (including changing its duration -> changes overall interval!).
    // Performer A is completely independent, so its subject & tracks must execute 0 times!
    executions.length = 0;
    const updatedB = slideProgram("moveB", 4, 2);
    assert.ok(compiler.update(updatedB).success);
    assert.ok(fresh.update(updatedB).success);

    const second = compiler.motion.author.prepare("duo");
    assert.ok(second.success);
    const freshSecond = fresh.motion.author.prepare("duo");
    assert.ok(freshSecond.success);
    assert.deepEqual(second.value.read({ filmSecond: 0.5 }), freshSecond.value.read({ filmSecond: 0.5 }));
    assert.deepEqual(second.value.read({ filmSecond: 1.5 }), freshSecond.value.read({ filmSecond: 1.5 }));

    assert.equal(executions.filter((n) => n === "motion.subject").length, 1, "only edited performer B should re-bind subject");
    assert.equal(executions.filter((n) => n === "motion.performerTracks").length, 1, "only edited performer B should re-solve tracks");
    assert.equal(executions.filter((n) => n === "motion.propSites").length, 0, "props unchanged -> must backdate");
    assert.equal(executions.filter((n) => n === "motion.drives").length, 0, "drives unchanged -> must backdate");
    assert.equal(executions.filter((n) => n === "motion.performanceSolve").length, 1);
  } finally {
    compiler.close();
    fresh.close();
  }
});

test("cold audit prepares the performance once instead of twice", () => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  try {
    for (const decl of twoPerformerScene(2, 1)) assert.ok(compiler.add(decl).success);
    const audited = compiler.motion.audit.check("duo", { numerator: 4, denominator: 1 });
    assert.ok(audited.success);
    assert.equal(executions.filter((n) => n === "motion.performanceSolve").length, 1);
    assert.equal(executions.filter((n) => n === "motion.performerTracks").length, 2);
  } finally {
    compiler.close();
  }
});

test("work-count guard covers motion solve across performer edits", () => {
  const snapshots = [
    twoPerformerScene(2, 1),
    twoPerformerScene(3, 1),
  ];
  guard(
    snapshots,
    (database) => {
      const registry = { register: database.register };
      const bindHuman = productionServices.human(registry);
      const bindModel = productionServices.model(registry, (req) => bindHuman(req));
      const bindEnvironment = productionServices.environment(registry);
      const bindMotion = productionServices.motion(registry);
      function wrap(run: IBinding): IAutoMovieCompilerRequest {
        const view: IAutoMovieCompilerRequest = {
          get model() { return bindModel(view); },
          get environment() { return bindEnvironment(view); },
          get motion() { return bindMotion(view); },
          get staging(): never { throw new Error("Nothing here is staged."); },
          with: (local: IAutoMovieDeclaration) => wrap(run.extend(local)),
          observe: run.observe,
          run,
        };
        run.setOwner(view);
        return view;
      }
      const view = wrap(database.bind("", []));
      return (scope) => {
        const demand = scope === "part" ? { performers: ["a"] } : {};
        const reader = view.motion.author.prepare("duo", demand);
        assert.ok(reader.success);
        const sample = reader.value.read({ filmSecond: 0.5 });
        assert.ok(sample.success);
        return sample.value.performers.map((p) => ({ id: p.id, position: p.root.position }));
      };
    },
    (whole) => whole.filter((row) => row.id === "a"),
    [
      "motion.action.a.moveA", "motion.action.b.moveB",
      "motion.subjectBinding", "motion.subjectBinding",
      "motion.humanTracks", "motion.humanTracks",
      "motion.performanceBinding",
      "motion.action.a.moveA", "motion.action.b.moveB",
      "motion.subjectBinding",
      "motion.humanTracks",
      "motion.performanceBinding",
    ],
  );
});
