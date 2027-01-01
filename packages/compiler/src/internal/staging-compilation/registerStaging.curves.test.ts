import {
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsContactReading,
  AutoMovieKinematicsLoadReading,
  AutoMovieKinematicsMassSupport,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsSurfacePreparing,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { momentAt } from "../test/trial/momentAt";
import { spanOf } from "../test/trial/spanOf";

/** A prescribed hinge with alternating one-second strokes and no free body. */
function strokes(count: number, angle: number): IAutoMovieStaging {
  const trial = createBarrierStaging();
  const knots = Array.from({ length: count + 1 }, (_, i) => momentAt("k" + i, i));
  const keys = knots.map(({ id }, i) => ({
    at: atMoment(id), values: [{ of: "hinge", axis: "lift", value: i % 2 ? angle : 0, rate: 0 }],
  }));
  return {
    ...trial, bodies: [trial.bodies[1]!], end: atMoment("k" + count),
    statements: [
      ...knots,
      baseOf("strokes", "barrier", spanOf(atMoment("k0"), atMoment("k" + count)), keys),
    ],
  };
}

/** Read the published coefficients through the real prepared player. */
function trace(motion: IAutoMovieStagedMotion, count: number, angle: number) {
  const index = motion.bodies[0]!.coordinates[0]!;
  const curve = motion.curves[index]!;
  assert.equal(curve.times.length, count + 1);
  let probes = 0;
  let copies = 0;
  let bulk = 0;
  let pulls = 0;
  const snapshots: Float64Array[] = [];
  const borrowed: number[] = [];
  const coefficients = new Proxy(curve.coefficients, {
    get(target, key) {
      ++pulls;
      if (key === "slice") return (...args: Parameters<Float64Array["slice"]>) => {
        const block = target.slice(...args);
        snapshots.push(block);
        return block;
      };
      if (key === "subarray") return (start: number, end: number) => {
        borrowed.push(start, end);
        return target.subarray(start, end);
      };
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const times = new Proxy(curve.times, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (typeof value === "function") {
        ++bulk;
        return value.bind(target);
      }
      if (key === "buffer") ++bulk;
      if (key !== "length") ++probes;
      return value;
    },
  });
  const curves = motion.curves.map((one, i) => i !== index ? one : {
    ...one, times,
    get coefficients() {
      ++copies;
      return coefficients;
    },
  });
  const measured = AutoMovieKinematicsMotionPlaying.prepare({ motion: { ...motion, curves } });
  const clean = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(measured.success && clean.success);
  assert.deepEqual(measured.warnings, clean.warnings);
  assert.ok(copies > 0 && copies <= count + 2);
  // Only isStill may inspect the coefficients before the solitary curve is copied.
  // Its first nonzero power belongs to the very first stroke.
  assert.ok(pulls <= count + 2, String(pulls));
  assert.ok(probes > 0 && probes <= 2 * count + 8);
  // A solitary curve cannot have an interior knot collision with another clock.
  assert.equal(bulk, 0);
  bulk = 0;
  assert.deepEqual(borrowed, []);
  assert.deepEqual(snapshots, [curve.coefficients]);
  assert.notEqual(snapshots[0]!.buffer, curve.coefficients.buffer);
  const before = copies;
  const prepared = pulls;
  return () => {
    for (const fps of [30, 60]) {
      const requests: AutoMovieKinematicsMotionPlaying.IRead[] = [
        { second: count - 0.5, side: "right", rates: true },
        ...Array.from({ length: fps }, (_, i) => ({ second: i / fps, rates: true })),
        { second: 1, side: "left", rates: true }, { second: 1, side: "right", rates: true },
        { second: 0.5, side: "right", rates: true },
      ];
      probes = 0;
      const frames: readonly IAutoMovieStagedSample[] = measured.value.batch(requests);
      assert.deepEqual(frames, requests.map((request): IAutoMovieStagedSample => clean.value.read(request)));
      assert.equal(frames.length, fps + 4);
      for (const [i, value, rate] of [
        [0, angle / 2, -1.5 * angle], [fps + 1, angle, 0], [fps + 2, angle, 0], [fps + 3, angle / 2, 1.5 * angle],
      ] as const) {
        const body = frames[i]!.bodies[0]!;
        assert.ok(body.type === "present" && body.values[0] === value && body.rates?.[0] === rate);
      }
      // Two endpoint reads and three cursor reads per frame, plus
      // the three nonsequential seeks and a sided boundary search.
      assert.ok(probes > 0 && probes <= 5 * frames.length + 24, String(probes));
      for (const second of [count - 0.5, 0.5, count / 2 + 0.5, 0.5]) {
        probes = 0;
        assert.deepEqual(measured.value.read({ second }), clean.value.read({ second }));
        assert.ok(probes > 0 && probes <= 6, String(probes));
      }
      assert.equal(copies, before);
      assert.equal(pulls, prepared);
      assert.equal(bulk, 0);
    }
  };
}

test.each([16, 32])("%i declared strokes have no physical preparations even on a cold request", (count) => {
  using clearance = vi.spyOn(AutoMovieKinematicsClearanceMeasuring, "prepare");
  using contacts = vi.spyOn(AutoMovieKinematicsContactReading, "read");
  using support = vi.spyOn(AutoMovieKinematicsMassSupport, "measure");
  using gaps = vi.spyOn(AutoMovieKinematicsSurfacePreparing, "gaps");
  using lines = vi.spyOn(AutoMovieKinematicsSurfacePreparing, "lines");
  using loads = vi.spyOn(AutoMovieKinematicsLoadReading, "prepare");
  const actual = () => [clearance, contacts, support, gaps, lines, loads].map((spy) => spy.mock.calls.length);
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") runs.push(name);
    },
  });
  const trial = strokes(count, 24);
  const key = { staging: trial.id };
  assert.ok(compiler.replace([trial]).success);
  const installed = actual();
  const first = compiler.staging.motion(key);
  assert.ok(first.success);
  assert.deepEqual(first.value.relations, []);
  assert.equal(first.value.curves[first.value.bodies[0]!.coordinates[0]!]!.times.length, count + 1);
  const cold = actual();
  const absent = ["mass", "gaps", "clearances", "rigClearance", "poseSurfaces", "loadReader", "report"];
  const unwanted = runs.filter((name) => absent.some((item) => name === "stagingCompilation." + item));
  const reader = compiler.staging.prepareLoads(key);
  assert.ok(reader.success);
  for (const side of ["left", "right"] as const) for (const second of [count, 0.5, 1, 0.5]) {
    assert.deepEqual(reader.value.read({ second, side }), []);
    const selected = compiler.staging.loads({ ...key, second, side });
    assert.ok(selected.success);
    assert.deepEqual(selected.value, []);
  }
  assert.deepEqual(compiler.staging.motion(key), first);
  // With no relation the load list has zero entries at every instant, on both sides of each cut.
  const zero = [0, 0, 0, 0, 0, 0];
  assert.deepEqual({ installed, cold, replay: actual(), unwanted }, { installed: zero, cold: zero, replay: zero, unwanted: [] });
});

test("arbitrary actor names and input orders keep a prescribed channel independent of other edits", () => {
  const trial = createBarrierStaging();
  const arm = trial.bodies[1]!;
  const rig = arm.rig;
  assert.ok(rig.type === "rig");
  for (const reversed of [false, true]) {
    const names = reversed ? ["west-73", "east-42"] : ["barrier", "unused"];
    const body = names[0]!;
    const make = (angle: number, other: number): IAutoMovieStaging => {
      const moments = [momentAt("a1", 0), momentAt("b3", 1), momentAt("c7", 2)];
      const bodies = names.map((id) => ({ ...arm, id, rig: { ...rig, id: id + "-rig" } }));
      const bases = names.map((id, i) => baseOf("s-" + id, id, spanOf(atMoment("a1"), atMoment("c7")),
        moments.map(({ id: at }, j) => ({
          at: atMoment(at),
          values: [{ of: "hinge", axis: "lift", value: j === 1 ? (i === 0 ? angle : other) : 0, rate: 0 }],
        })),
      ));
      return {
        ...trial, id: "take-" + body, end: atMoment("c7"),
        bodies: reversed ? bodies.reverse() : bodies,
        statements: [...moments, ...(reversed ? bases.reverse() : bases)],
      };
    };
    const calls: string[] = [];
    using session = new AutoMovieCompiler({
      observe({ name, type }) {
        if (type !== "execute" && type !== "service") return;
        calls.push(name);
      },
    });
    const demand = { outputs: [{ body, links: [], channels: ["hinge"] }] };
    for (const [angle, other] of [[24, 12], [24, 12.00001], [24.00001, 12.00001], [24, 12]] as const) {
      const stage = make(angle, other);
      const request = { staging: stage.id, demand };
      calls.length = 0;
      const installedStage = session.replace([stage]);
      assert.ok(installedStage.success, JSON.stringify(installedStage.success ? [] : installedStage.errors));
      assert.equal(calls.length, 0);
      const actual = session.staging.motion(request);
      assert.ok(actual.success);
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: actual.value });
      assert.ok(reader.success);
      const sample = reader.value.read({ second: 0.5, side: "left", rates: true }).bodies[reversed ? 1 : 0]!;
      assert.ok(sample.type === "present");
      assert.ok(Math.abs(sample.values[0]! - angle / 2) < 1e-9);
      assert.ok(Math.abs(sample.rates![0]! - angle * 1.5) < 1e-9);
      assert.equal(actual.value.bodies[reversed ? 0 : 1]!.coordinates[0], -1);
      for (const name of ["base", "check", "motion"])
        assert.ok(calls.filter((call) => call === "stagingCompilation." + name).length <= 1, name);
      for (const name of ["pose", "mass", "flight", "loose", "approach", "report", "clearances"])
        assert.ok(!calls.includes("stagingCompilation." + name), name);
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace([structuredClone(stage)]).success);
      assert.deepEqual(actual, fresh.staging.motion(request));
      calls.length = 0;
      assert.deepEqual(session.staging.motion(request), actual);
      assert.deepEqual(calls, []);
    }
  }
});

test("declared strokes compile once without a pose or simulation and play by indexed lookup", () => {
  for (const count of [16, 32]) {
    const calls: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" || type === "service") calls.push(name);
      },
    });
    const work = (...names: string[]) => names.map((name) =>
      calls.filter((item) => item === "stagingCompilation." + name).length);
    const readers: (() => void)[] = [];
    try {
      for (const angle of [24, 48]) {
        const stage = strokes(count, angle);
        assert.ok(compiler.replace([stage]).success);
        const request = { staging: stage.id };
        calls.length = 0;
        const motion = compiler.staging.motion(request);
        assert.ok(motion.success, JSON.stringify(motion.warnings));
        assert.deepEqual(work("played", "base", "report", "pose", "approach", "loose", "flight"), [1, 1, 0, 0, 0, 0, 0]);
        assert.equal(work("check")[0], 1);
        const loads = compiler.staging.prepareLoads(request);
        assert.ok(loads.success);
        const result = compiler.staging.compile(request);
        assert.ok(result.success);
        assert.deepEqual(result.value.motion, motion.value);
        assert.deepEqual(work("played", "base", "loadReader", "report", "pose", "approach", "loose", "flight"),
          [1, 1, 1, 1, 0, 0, 0, 0]);
        const fresh = new AutoMovieCompiler();
        try {
          assert.ok(fresh.replace([structuredClone(stage)]).success);
          assert.deepEqual(result, fresh.staging.compile(request));
        } finally {
          fresh.close();
        }
        readers.push(trace(motion.value, count, angle));
        calls.length = 0;
        assert.deepEqual(compiler.staging.motion(request), motion);
        assert.deepEqual(compiler.staging.compile(request), result);
        for (const read of readers) read();
        for (const second of [count, 0.5, 1, 0.5])
          assert.deepEqual(loads.value.read({ second, side: "left" }), []);
        assert.deepEqual(calls, []);
      }
    } finally {
      compiler.close();
    }
    for (const read of readers) read();
  }
});

test("declared strokes hand over one moment without reading other coefficient blocks", () => {
  for (const count of [16, 32]) {
    const compiler = new AutoMovieCompiler();
    try {
      const stage = strokes(count, 24);
      assert.ok(compiler.replace([stage]).success);
      const result = compiler.staging.motion({ staging: stage.id });
      assert.ok(result.success);
      const motion = result.value;
      const all = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(all.success);
      const index = motion.bodies[0]!.coordinates[0]!;
      const curve = motion.curves[index]!;
      assert.equal(curve.times.length, count + 1);
      for (const second of [count - 0.5, 1, count / 2, 0.5, count - 1])
        for (const side of ["left", "right"] as const) {
          const piece = side === "left" ? Math.ceil(second) - 1 : Math.floor(second);
          let probes = 0;
          const borrowed: number[][] = [];
          const watch = (array: Float64Array, stride: number) => new Proxy(array, {
            get(target, key) {
              if (key === "length") return target.length;
              if (key === "subarray") return (from: number, to: number) => {
                borrowed.push([stride, from, to]);
                return target.subarray(from, to);
              };
              // An iterator, .slice(), .join() or raw buffer could visit
              // the entire motion while leaving only a short view at exit.
              if (stride !== 1 || typeof key !== "string" || !/^\d+$/.test(key))
                assert.fail(`Unexpected access to stride ${stride} at ${String(key)}`);
              ++probes;
              return Reflect.get(target, key, target);
            },
          });
          const curves = motion.curves.map((one, i) => i === index ? {
            ...one, times: watch(one.times, 1), coefficients: watch(one.coefficients, 4),
          } : one);
          const answer = AutoMovieKinematicsMotionPlaying.state({ motion: { ...motion, curves }, second, side });
          assert.ok(answer.success);
          assert.deepEqual(answer.value.bodies[0]!.sample, all.value.read({ second, side, rates: true }).bodies[0]);
          assert.deepEqual(borrowed, [[4, 4 * piece, 4 * piece + 4], [1, piece, piece + 2]]);
          // Three reads per binary search step (knot and pass endpoints)
          // plus first, last, local origin and the pass length.
          assert.ok(probes > 0 && probes <= 9 + 3 * (31 - Math.clz32(count)), String(probes));
        }
    } finally {
      compiler.close();
    }
  }
});

test("Prove zero bearing work for an empty public load request", () => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") runs.push(name);
    },
  });
  const emptyStaging = strokes(4, 24);
  assert.ok(compiler.replace([emptyStaging]).success);
  const key = { staging: emptyStaging.id };
  const prepared = compiler.staging.prepareLoads(key);
  assert.ok(prepared.success);
  const firstRead = prepared.value.read({ second: 3.5, side: "left" });
  const secondRead = prepared.value.read({ second: 0.5, side: "right" });
  assert.deepEqual(firstRead, []);
  assert.deepEqual(secondRead, []);
  // Fresh empty array returned on each read (never aliasing caller-mutated buffers).
  assert.notEqual(firstRead, secondRead);
  for (const [second, side] of [[4, "left"], [0, "right"], [1, "left"], [1, "right"]] as const) {
    const point = compiler.staging.loads({ ...key, second, side });
    assert.ok(point.success);
    assert.deepEqual(point.value, []);
  }
  assert.deepEqual(
    runs.filter((name) => name === "stagingCompilation.mass" || name === "stagingCompilation.clearances"),
    [],
  );

  // Positive control: a 2 kg resting block under 9.81 m/s² supported during [0, 1]
  // reports 19.62 N while active, null while inactive, and agrees across both cut sides.
  const floor: IAutoMovieStaging["bodies"][number] = {
    id: "floor",
    fixed: true,
    rig: {
      type: "rig",
      id: "floor-rig",
      materials: [{ id: "stone", friction: 0.6, restitution: 0, compliance: 0 }],
      links: [{ id: "base", mass: null, solids: [] }],
      sites: [{
        id: "top",
        on: {
          type: "link",
          id: "base",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        surface: {
          type: "patch",
          outline: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }],
        },
        material: "stone",
      }],
    },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  };
  const block: IAutoMovieStaging["bodies"][number] = {
    id: "block",
    fixed: false,
    rig: {
      type: "rig",
      id: "block-rig",
      materials: [{ id: "wood", friction: 0.6, restitution: 0, compliance: 0 }],
      links: [{
        id: "root",
        mass: {
          mass: 2,
          centre: { x: 0, y: 0.1, z: 0 },
          moments: { x: 0.01, y: 0.01, z: 0.01 },
          products: { x: 0, y: 0, z: 0 },
        },
        solids: [],
      }],
      sites: [{
        id: "bottom",
        on: {
          type: "link",
          id: "root",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
        },
        surface: {
          type: "patch",
          outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }],
        },
        material: "wood",
      }],
    },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  };
  const loadedStaging: IAutoMovieStaging = {
    type: "staging",
    id: "resting-load",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: atMoment("end"),
    bodies: [floor, block],
    statements: [
      momentAt("start", 0),
      momentAt("lift", 1),
      momentAt("end", 2),
      {
        type: "relation",
        id: "rest",
        during: spanOf(atMoment("start"), atMoment("lift")),
        meet: "surfaces",
        a: { type: "body", body: "floor", frame: "top" },
        b: { type: "body", body: "block", frame: "bottom" },
      },
    ],
  };
  assert.ok(compiler.replace([emptyStaging, loadedStaging]).success);
  using fresh = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(fresh.replace([emptyStaging, loadedStaging]).success);

  const active = compiler.staging.loads({ staging: loadedStaging.id, second: 0.5, side: "right" });
  const atLiftLeft = compiler.staging.loads({ staging: loadedStaging.id, second: 1.0, side: "left" });
  const atLiftRight = compiler.staging.loads({ staging: loadedStaging.id, second: 1.0, side: "right" });
  const afterLift = compiler.staging.loads({ staging: loadedStaging.id, second: 1.5, side: "right" });
  assert.ok(active.success && atLiftLeft.success && atLiftRight.success && afterLift.success);
  assert.deepEqual(atLiftRight.value, [null]);
  assert.deepEqual(afterLift.value, [null]);
  for (const sample of [active.value, atLiftLeft.value]) {
    assert.equal(sample.length, 1);
    assert.ok(sample[0]?.type === "loaded");
    assert.ok(Math.abs(sample[0].force.y - 19.62) < 1e-6, JSON.stringify(sample[0]));
  }
  assert.deepEqual(active, fresh.staging.loads({ staging: loadedStaging.id, second: 0.5, side: "right" }));

  // Unrelated edit to loadedStaging leaves emptyStaging loads untouched.
  const beforeEmpty = runs.length;
  const replay = compiler.staging.loads({ ...key, second: 1, side: "right" });
  assert.ok(replay.success);
  assert.deepEqual(replay.value, []);
  assert.equal(runs.length, beforeEmpty);
  const held = compiler.staging.prepareLoads({ staging: loadedStaging.id });
  assert.ok(held.success);
  assert.deepEqual(held.value.read({ second: 1, side: "left" }), atLiftLeft.value);
  assert.ok(compiler.replace([emptyStaging]).success);
  assert.ok(!compiler.staging.prepareLoads({ staging: loadedStaging.id }).success);
  assert.deepEqual(held.value.read({ second: 1, side: "right" }), [null]);
  compiler.close();
  assert.deepEqual(held.value.read({ second: 0.5, side: "right" }), active.value);
  assert.deepEqual(held.value.read({ second: 1, side: "left" }), atLiftLeft.value);
  assert.deepEqual(held.value.read({ second: 1, side: "right" }), [null]);
});

test("Prove which passes a declared stroke requires before the first seek", () => {
  const trialBase = createBarrierStaging();
  const hingeTemplate = trialBase.bodies[1]!;
  assert.ok(hingeTemplate.rig.type === "rig");
  const hingeRig = hingeTemplate.rig;

  const makeStrokeWithUnrelated = (
    angle: number,
    options?: { readonly clearance?: IAutoMovieStaging["clearance"]; readonly extraBody?: IAutoMovieStaging["bodies"][number] },
  ): IAutoMovieStaging => {
    const knots = Array.from({ length: 5 }, (_, i) => momentAt(`k${i}`, i));
    const keys = (deg: number) =>
      knots.map(({ id }, i) => ({
        at: atMoment(id),
        values: [{ of: "hinge", axis: "lift", value: i % 2 ? deg : 0, rate: 0 }],
      }));
    const idleBody: IAutoMovieStaging["bodies"][number] = {
      ...hingeTemplate,
      id: "idle",
      rig: { ...hingeRig, id: "idle-rig" },
      start: { in: { type: "world" }, place: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    };
    return {
      ...trialBase,
      id: "stroke-selective",
      clearance: options?.clearance ?? null,
      bodies: [
        hingeTemplate,
        idleBody,
        ...(options?.extraBody ? [options.extraBody] : []),
      ],
      end: atMoment("k4"),
      statements: [
        ...knots,
        baseOf("stroke-barrier", "barrier", spanOf(atMoment("k0"), atMoment("k4")), keys(angle)),
        baseOf("stroke-idle", "idle", spanOf(atMoment("k0"), atMoment("k4")), keys(30)),
      ],
    };
  };

  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") runs.push(name);
    },
  });
  const count = (name: string): number => runs.filter((item) => item === name).length;
  // Preserve the original omitted-links demand request alongside explicit `links: []` (channel-only).
  const demand = { outputs: [{ body: "barrier", channels: ["hinge"] }] } as const;
  const channelOnlyDemand = { outputs: [{ body: "barrier", links: [] as const, channels: ["hinge"] }] } as const;

  // Phase 1: Submission runs zero staging passes.
  const initial = makeStrokeWithUnrelated(24);
  assert.ok(compiler.replace([initial]).success);
  assert.equal(runs.length, 0);

  // Phase 2: Cold setup with coordinate-only demand for `barrier.hinge` skips pose/mass/clearance/loads/report
  // and leaves the unrelated `idle` body unlaid (rest curve only).
  const first = compiler.staging.motion({ staging: initial.id, demand });
  assert.ok(first.success, JSON.stringify(first.success ? [] : first.errors));
  assert.equal(count("stagingCompilation.played"), 1);
  assert.equal(count("stagingCompilation.base"), 1);
  // Exact check count: 1 demanded body step check (undemanded `idle` step and redundant whole check skipped).
  assert.equal(count("stagingCompilation.check"), 1);
  assert.equal(count("stagingCompilation.motion"), 1);
  for (const skipped of [
    "pose", "approach", "mass", "flight", "loose", "lag",
    "rigClearance", "clearanceBodies", "clearanceAssembly", "clearances",
    "loadReader", "report",
  ]) {
    assert.equal(count(`stagingCompilation.${skipped}`), 0, `unexpected ${skipped}`);
  }
  const barrierBody = first.value.bodies.find(({ id }) => id === "barrier")!;
  const idleBody = first.value.bodies.find(({ id }) => id === "idle")!;
  assert.ok(barrierBody.coordinates.length === 1 && barrierBody.coordinates[0]! >= 0);
  // Coordinate-only demand skips laying idle's curves.
  assert.equal(idleBody.coordinates[0], -1);
  // Explicit `links: []` leaves barrier's root unread while omitted `links` reads all links.
  assert.ok(!(first.value.unread?.some((u) => u.body === 0 && u.root)));
  const channelOnly = compiler.staging.motion({ staging: initial.id, demand: channelOnlyDemand });
  assert.ok(channelOnly.success);
  assert.ok(channelOnly.value.unread?.some((u) => u.body === 0 && u.root));
  assert.ok(channelOnly.value.unread?.some((u) => u.body === 1 && u.coordinates.includes(0)));
  assert.equal(channelOnly.value.bodies[1]!.coordinates[0], -1);

  // Phase 3: First and shuffled seeks match exact analytic cubic h(u) = angle*(3u^2 - 2u^3), h'(u) = 6*angle*u*(1-u).
  const beforeReads = runs.length;
  const retained24 = AutoMovieKinematicsMotionPlaying.prepare({ motion: first.value });
  assert.ok(retained24.success);
  for (const [second, expectedVal, expectedRate] of [
    [0.25, 24 * (3 * 0.0625 - 2 * 0.015625), 24 * 6 * 0.25 * 0.75],
    [0.75, 24 * (3 * 0.5625 - 2 * 0.421875), 24 * 6 * 0.75 * 0.25],
    [0.5, 12, 36],
    [1.0, 24, 0],
  ] as const) {
    const sample = retained24.value.read({ second, side: "left", rates: true }).bodies[0]!;
    assert.ok(sample.type === "present");
    assert.ok(Math.abs(sample.values[0]! - expectedVal) < 1e-9, `val@${second}: ${sample.values[0]} vs ${expectedVal}`);
    assert.ok(Math.abs(sample.rates![0]! - expectedRate) < 1e-9, `rate@${second}: ${sample.rates![0]} vs ${expectedRate}`);
  }
  // Idle body remains at rest (0) because selective demand skipped laying its base.
  const idleSample = retained24.value.read({ second: 1.0, side: "left", rates: true }).bodies[1]!;
  assert.ok(idleSample.type === "present" && idleSample.values[0] === 0);
  assert.equal(runs.length, beforeReads);

  // Phase 4: Warm replay executes zero passes.
  assert.deepEqual(compiler.staging.motion({ staging: initial.id, demand }), first);
  assert.equal(runs.length, beforeReads);

  // Phase 5: Fresh reference parity.
  using fresh24 = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(fresh24.replace([initial]).success);
  assert.deepEqual(first, fresh24.staging.motion({ staging: initial.id, demand }));

  // Phase 6: Relevant edit updates polynomial while old retained reader keeps original 24 deg values;
  // unrelated declaration edit executes zero passes for `stroke-selective`; undo restores exact original.
  const edited = makeStrokeWithUnrelated(48);
  assert.ok(compiler.replace([edited]).success);
  const secondMotion = compiler.staging.motion({ staging: edited.id, demand });
  assert.ok(secondMotion.success);
  const player48 = AutoMovieKinematicsMotionPlaying.prepare({ motion: secondMotion.value });
  assert.ok(player48.success);
  const mid48 = player48.value.read({ second: 0.5, side: "left", rates: true }).bodies[0]!;
  assert.ok(mid48.type === "present" && Math.abs(mid48.values[0]! - 24) < 1e-9 && Math.abs(mid48.rates![0]! - 72) < 1e-9);
  // Old retained player from before edit still reads original 12 deg at t = 0.5 s.
  const oldMid = retained24.value.read({ second: 0.5, side: "left", rates: true }).bodies[0]!;
  assert.ok(oldMid.type === "present" && Math.abs(oldMid.values[0]! - 12) < 1e-9);

  // Unrelated staging edit causes zero executions for `stroke-selective`.
  const unrelated: IAutoMovieStaging = { ...strokes(2, 10), id: "unrelated-stroke" };
  assert.ok(compiler.replace([edited, unrelated]).success);
  const beforeUnrelatedRead = runs.length;
  assert.deepEqual(compiler.staging.motion({ staging: edited.id, demand }), secondMotion);
  assert.equal(runs.length, beforeUnrelatedRead);

  // Undo back to 24 deg restores exact original motion and matches fresh compiler.
  assert.ok(compiler.replace([initial]).success);
  const undone = compiler.staging.motion({ staging: initial.id, demand });
  assert.deepEqual(undone, first);

  // Phase 7: Positive controls forcing pertinent checks:
  // (a) Non-null clearance with solids forces clearance preparation/measurement.
  const clearedRuns: string[] = [];
  using clearedCompiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") clearedRuns.push(name);
    },
  });
  const solidBox = {
    kind: "box" as const,
    id: "blade",
    material: "steel",
    halfExtents: { x: 0.4, y: 0.05, z: 0.05 },
    transform: { position: { x: 0.4, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const solidRig = (id: string) => ({
    ...hingeRig,
    id,
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: hingeRig.links.map((link, idx) => (idx === 1 ? { ...link, solids: [solidBox] } : link)),
  });
  const baseCleared = makeStrokeWithUnrelated(24, { clearance: { margin: 0.01 } });
  const withClearance: IAutoMovieStaging = {
    ...baseCleared,
    bodies: [
      { ...baseCleared.bodies[0]!, rig: solidRig("cleared-barrier") },
      {
        ...baseCleared.bodies[1]!,
        rig: solidRig("cleared-obstacle"),
        start: { in: { type: "world" }, place: { position: { x: 0.5, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      },
    ],
  };
  assert.ok(clearedCompiler.replace([withClearance]).success);
  const clearedMotion = clearedCompiler.staging.motion({ staging: withClearance.id, demand });
  assert.ok(clearedMotion.success);
  assert.ok(clearedRuns.some((n) => n === "stagingCompilation.clearances" || n === "stagingCompilation.rigClearance"));

  // (b) Invalid joint limit (angle exceeding declared hinge range) produces a finding.
  const boundedRig = {
    ...hingeRig,
    id: "bounded-hinge",
    joints: hingeRig.joints!.map((joint) =>
      joint.motion.type === "axes"
        ? {
            ...joint,
            motion: {
              ...joint.motion,
              axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: -45, most: 45 } })),
            },
          }
        : joint,
    ),
  };
  const baseOutOfRange = makeStrokeWithUnrelated(120);
  const outOfRange: IAutoMovieStaging = {
    ...baseOutOfRange,
    bodies: [{ ...baseOutOfRange.bodies[0]!, rig: boundedRig }, baseOutOfRange.bodies[1]!],
  };
  assert.ok(clearedCompiler.replace([outOfRange]).success);
  const rangeCompiled = clearedCompiler.staging.compile({ staging: outOfRange.id });
  assert.ok(rangeCompiled.success);
  assert.ok(rangeCompiled.warnings?.some((w) => w.kind === "range"));

  // (c) A goal-driven staging forces pose solves (unlike the declared stroke).
  const goalRuns: string[] = [];
  using goalCompiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") goalRuns.push(name);
    },
  });
  const withGoals = createRidingBarrier({ demand: false });
  assert.ok(goalCompiler.replace([withGoals]).success);
  assert.ok(goalCompiler.staging.motion({ staging: withGoals.id }).success);
  assert.ok(goalRuns.includes("stagingCompilation.pose"));
});

test("end-to-end output demand covers referenced rigs, cold/repeat/reorder/edit/undo, carrier dependency, empty, resting and channel-only requests", () => {
  const trialBase = createBarrierStaging();
  const hingeTemplate = trialBase.bodies[1]!;
  assert.ok(hingeTemplate.rig.type === "rig");
  const refRigA = { ...hingeTemplate.rig, id: "ref-hinge-a" };
  const refRigB = { ...hingeTemplate.rig, id: "ref-hinge-b" };
  const refRigRest = { ...hingeTemplate.rig, id: "ref-hinge-rest" };

  const makeMulti = (angleA: number, angleB: number): IAutoMovieStaging => {
    const knots = Array.from({ length: 3 }, (_, i) => momentAt(`m${i}`, i));
    const keys = (deg: number) =>
      knots.map(({ id }, i) => ({
        at: atMoment(id),
        values: [{ of: "hinge", axis: "lift", value: i % 2 ? deg : 0, rate: 0 }],
      }));
    return {
      ...trialBase,
      id: "multi-ref-demand",
      clearance: null,
      end: atMoment("m2"),
      bodies: [
        { ...hingeTemplate, id: "armA", rig: { type: "reference", target: "rig", id: refRigA.id } },
        {
          ...hingeTemplate,
          id: "armB",
          rig: { type: "reference", target: "rig", id: refRigB.id },
          start: { in: { type: "world" }, place: { position: { x: 5, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
        {
          ...hingeTemplate,
          id: "resting",
          rig: { type: "reference", target: "rig", id: refRigRest.id },
          start: { in: { type: "world" }, place: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      ],
      statements: [
        ...knots,
        baseOf("move-a", "armA", spanOf(atMoment("m0"), atMoment("m2")), keys(angleA)),
        baseOf("move-b", "armB", spanOf(atMoment("m0"), atMoment("m2")), keys(angleB)),
      ],
    };
  };

  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") runs.push(name);
    },
  });
  const count = (name: string): number => runs.filter((n) => n === name).length;
  const initial = makeMulti(24, 36);
  assert.ok(compiler.replace([refRigA, refRigB, refRigRest, initial]).success);

  // Full reference playback for parity comparisons.
  using fullRef = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(fullRef.replace([refRigA, refRigB, refRigRest, initial]).success);
  const fullMotion = fullRef.staging.motion({ staging: initial.id });
  assert.ok(fullMotion.success);
  const fullPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: fullMotion.value });
  assert.ok(fullPlayer.success);

  // 1. Cold selective truly channel-only request (`links: []`) for armA: skips armB curve and runs zero pose solves.
  const demandA = { outputs: [{ body: "armA", links: [] as const, channels: ["hinge"] }] } as const;
  const coldA = compiler.staging.motion({ staging: initial.id, demand: demandA });
  assert.ok(coldA.success);
  assert.equal(count("stagingCompilation.pose"), 0);
  assert.equal(count("stagingCompilation.canonicalRig"), 3);
  assert.ok(coldA.value.bodies[0]!.coordinates[0]! >= 0);
  assert.equal(coldA.value.bodies[1]!.coordinates[0], -1);
  assert.equal(coldA.value.bodies[2]!.coordinates[0], -1);
  // Verify `motion.unread` explicitly distinguishes unread bodies/roots from rest.
  assert.ok(coldA.value.unread?.some((u) => u.body === 1 && u.coordinates.includes(0)));
  assert.ok(coldA.value.unread?.some((u) => u.body === 0 && u.root));
  const fullLinksA = compiler.staging.motion({ staging: initial.id, demand: { outputs: [{ body: "armA" }] } });
  assert.ok(fullLinksA.success);
  assert.ok(!(fullLinksA.value.unread?.some((u) => u.body === 0 && u.root)));
  const playerA = AutoMovieKinematicsMotionPlaying.prepare({ motion: coldA.value });
  assert.ok(playerA.success);
  for (const second of [0, 0.5, 1, 1.5, 2]) {
    assert.deepEqual(
      playerA.value.read({ second, side: "left", rates: true }).bodies[0],
      fullPlayer.value.read({ second, side: "left", rates: true }).bodies[0],
    );
  }

  // 2. Warm repeat runs zero queries.
  const afterCold = runs.length;
  assert.deepEqual(compiler.staging.motion({ staging: initial.id, demand: demandA }), coldA);
  assert.equal(runs.length, afterCold);

  // 3. Second independent body request (armB) produces armB curve while leaving armA unlaid.
  const demandB = { outputs: [{ body: "armB", channels: ["hinge"] }] } as const;
  const onlyB = compiler.staging.motion({ staging: initial.id, demand: demandB });
  assert.ok(onlyB.success);
  assert.equal(onlyB.value.bodies[0]!.coordinates[0], -1);
  assert.ok(onlyB.value.bodies[1]!.coordinates[0]! >= 0);
  const playerB = AutoMovieKinematicsMotionPlaying.prepare({ motion: onlyB.value });
  assert.ok(playerB.success);
  assert.deepEqual(
    playerB.value.read({ second: 1, side: "left", rates: true }).bodies[1],
    fullPlayer.value.read({ second: 1, side: "left", rates: true }).bodies[1],
  );

  // 4. Reordered outputs ([armB, armA] vs [armA, armB]) produce identical sampled values to full playback.
  const ab = compiler.staging.motion({ staging: initial.id, demand: { outputs: [{ body: "armA" }, { body: "armB" }] } });
  const ba = compiler.staging.motion({ staging: initial.id, demand: { outputs: [{ body: "armB" }, { body: "armA" }] } });
  assert.ok(ab.success && ba.success);
  const pAB = AutoMovieKinematicsMotionPlaying.prepare({ motion: ab.value });
  const pBA = AutoMovieKinematicsMotionPlaying.prepare({ motion: ba.value });
  assert.ok(pAB.success && pBA.success);
  for (const idx of [0, 1]) {
    assert.deepEqual(
      pAB.value.read({ second: 0.75, side: "left", rates: true }).bodies[idx],
      pBA.value.read({ second: 0.75, side: "left", rates: true }).bodies[idx],
    );
    assert.deepEqual(
      pAB.value.read({ second: 0.75, side: "left", rates: true }).bodies[idx],
      fullPlayer.value.read({ second: 0.75, side: "left", rates: true }).bodies[idx],
    );
  }

  // 5. Empty and resting requests leave moving bodies unlaid and match resting parity with full playback.
  const empty = compiler.staging.motion({ staging: initial.id, demand: { outputs: [] } });
  assert.ok(empty.success);
  assert.deepEqual(empty.value.bodies.map((b) => b.coordinates[0]), [-1, -1, -1]);
  const resting = compiler.staging.motion({ staging: initial.id, demand: { outputs: [{ body: "resting" }] } });
  assert.ok(resting.success);
  assert.deepEqual(resting.value.bodies.map((b) => b.coordinates[0]), [-1, -1, -1]);
  const pRest = AutoMovieKinematicsMotionPlaying.prepare({ motion: resting.value });
  assert.ok(pRest.success);
  assert.deepEqual(
    pRest.value.read({ second: 1, side: "left", rates: true }).bodies[2],
    fullPlayer.value.read({ second: 1, side: "left", rates: true }).bodies[2],
  );

  // 6. Irrelevant edit to armB leaves demanded armA values identical; undo restores exact initial result.
  const editedB = makeMulti(24, 54);
  assert.ok(compiler.replace([refRigA, refRigB, refRigRest, editedB]).success);
  const afterEditB = compiler.staging.motion({ staging: editedB.id, demand: demandA });
  assert.ok(afterEditB.success);
  const pAfterEditB = AutoMovieKinematicsMotionPlaying.prepare({ motion: afterEditB.value });
  assert.ok(pAfterEditB.success);
  assert.deepEqual(
    pAfterEditB.value.read({ second: 0.5, side: "left", rates: true }).bodies[0],
    playerA.value.read({ second: 0.5, side: "left", rates: true }).bodies[0],
  );
  assert.ok(compiler.replace([refRigA, refRigB, refRigRest, initial]).success);
  assert.deepEqual(compiler.staging.motion({ staging: initial.id, demand: demandA }), coldA);

  // 7. Carrier dependency: requesting carried `barrier` pulls in carrier `sledge` poses while skipping unrelated `cart`.
  const riding = createRidingBarrier({ demand: false });
  const ridingSelectiveRuns: string[] = [];
  using ridingSelective = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") ridingSelectiveRuns.push(name);
    },
  });
  const ridingFullRuns: string[] = [];
  using ridingFull = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") ridingFullRuns.push(name);
    },
  });
  assert.ok(ridingSelective.replace([riding]).success);
  assert.ok(ridingFull.replace([riding]).success);
  const barrierOnly = ridingSelective.staging.motion({ staging: riding.id, demand: { outputs: [{ body: "barrier" }] } });
  const ridingAll = ridingFull.staging.motion({ staging: riding.id });
  assert.ok(barrierOnly.success && ridingAll.success);
  const selPoses = ridingSelectiveRuns.filter((n) => n === "stagingCompilation.pose").length;
  const allPoses = ridingFullRuns.filter((n) => n === "stagingCompilation.pose").length;
  assert.ok(selPoses > 0 && selPoses < allPoses, `selective poses ${selPoses} vs full ${allPoses}`);
  const pBarrierOnly = AutoMovieKinematicsMotionPlaying.prepare({ motion: barrierOnly.value });
  const pRidingAll = AutoMovieKinematicsMotionPlaying.prepare({ motion: ridingAll.value });
  assert.ok(pBarrierOnly.success && pRidingAll.success);
  const barrierIdx = barrierOnly.value.bodies.findIndex(({ id }) => id === "barrier");
  assert.ok(barrierIdx >= 0);
  for (const second of [0, 0.5, 1, 1.5, 2]) {
    assert.deepEqual(
      pBarrierOnly.value.read({ second, side: "left", rates: true }).bodies[barrierIdx],
      pRidingAll.value.read({ second, side: "left", rates: true }).bodies[barrierIdx],
    );
  }
});

test("visual demand.tolerance lowers real curve work within 0.5 deg and shares cache on equivalent or clock-only demands", () => {
  const bodyExtent: number = 2.0;
  const radius: number = 4.0;
  const yawQ = (deg: number): IAutoMovieQuaternion => {
    const half: number = (deg * Math.PI) / 360;
    return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
  };

  const makeTurningStaging = (
    id: string,
    tolerance: IAutoMovieStaging["tolerance"],
  ): IAutoMovieStaging => ({
    type: "staging",
    id,
    tolerance,
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: atMoment("end"),
    bodies: [{
      id: "spinner",
      fixed: true,
      rig: {
        type: "rig",
        id: "spinner-rig",
        materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0 }],
        links: [{
          id: "root",
          mass: null,
          solids: [{
            kind: "box",
            id: "body-box",
            material: "steel",
            halfExtents: { x: bodyExtent / 2, y: 0.25, z: 0.25 },
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        }],
        joints: [],
      },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: yawQ(0) } },
    }],
    statements: [
      momentAt("start", 0),
      momentAt("end", 1),
      {
        type: "path",
        id: "spin",
        during: spanOf(atMoment("start"), atMoment("end")),
        pace: { type: "even", ramp: 0.25 },
        course: {
          type: "route",
          in: { type: "world" },
          frame: { type: "body", body: "spinner" },
          pieces: [{ kind: "turn", radius, angle: 180 }],
          attitude: {
            type: "along",
            axis: { x: 0, y: 0, z: 1 },
            upright: { x: 0, y: 1, z: 0 },
          },
        },
      },
    ],
  });

  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") runs.push(name);
    },
  });
  const tightStaging = makeTurningStaging("tight-spin", { distance: 0.001, angle: 0.1, time: 0.001 });
  const visualStaging = makeTurningStaging("visual-spin", { distance: 0.01, angle: 0.5, time: 0.001 });
  assert.ok(compiler.replace([tightStaging, visualStaging]).success);

  // 1. Visual demand lowers real curve knots on a tight-authored staging while keeping error <= 0.5 deg / <= 0.5% and > 0.
  const tightMotion = compiler.staging.motion({ staging: tightStaging.id });
  const loweredMotion = compiler.staging.motion({
    staging: tightStaging.id,
    demand: { tolerance: { distance: 0.01, angle: 0.5 } },
  });
  assert.ok(tightMotion.success && loweredMotion.success);
  const tightKnots: number = tightMotion.value.curves.reduce((sum, c) => sum + c.times.length, 0);
  const loweredKnots: number = loweredMotion.value.curves.reduce((sum, c) => sum + c.times.length, 0);
  assert.ok(loweredKnots < tightKnots, `expected lowered knots (${loweredKnots}) < tight knots (${tightKnots})`);

  const evenFraction = (second: number, duration: number, ramp: number): number => {
    if (second <= 0) return 0;
    if (second >= duration) return 1;
    if (second > duration / 2) return 1 - evenFraction(duration - second, duration, ramp);
    const speed: number = 1 / (duration - ramp);
    const half: number = ramp / 2;
    const jerk: number = (4 * speed) / (ramp * ramp);
    if (second <= half) return (jerk * second * second * second) / 6;
    if (second <= ramp) {
      const u: number = second - half;
      const s1: number = (jerk * half * half * half) / 6;
      const v1: number = (jerk * half * half) / 2;
      const a1: number = jerk * half;
      return s1 + v1 * u + (a1 * u * u) / 2 - (jerk * u * u * u) / 6;
    }
    return (speed * ramp) / 2 + speed * (second - ramp);
  };
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: loweredMotion.value });
  assert.ok(player.success);
  let maxAngleErr: number = 0;
  let maxPosErr: number = 0;
  for (const second of [0, 0.13, 0.27, 0.41, 0.5, 0.61, 0.77, 0.89, 1.0]) {
    const thetaRad: number = Math.PI * evenFraction(second, 1, 0.25);
    const refPos = {
      x: radius - radius * Math.cos(thetaRad),
      y: 0,
      z: radius * Math.sin(thetaRad),
    };
    const refQ: IAutoMovieQuaternion = yawQ(AutoMovieGeometryMath.degrees(thetaRad));
    const sample = player.value.read({ second }).bodies[0]!;
    assert.ok(sample.type === "present");
    const posErr: number = AutoMovieGeometryTolerance.positionError(
      { x: sample.frames[0]!, y: sample.frames[1]!, z: sample.frames[2]! },
      refPos,
    );
    if (posErr > maxPosErr) maxPosErr = posErr;
    const angleErr: number = AutoMovieGeometryTolerance.rotationErrorDegrees(
      { x: sample.frames[3]!, y: sample.frames[4]!, z: sample.frames[5]!, w: sample.frames[6]! },
      refQ,
    );
    if (angleErr > maxAngleErr) maxAngleErr = angleErr;
  }
  assert.ok(
    (maxPosErr > 0 || maxAngleErr > 0) &&
      maxAngleErr <= AutoMovieGeometryTolerance.POLICY.maxRotationDegrees &&
      maxPosErr <= AutoMovieGeometryTolerance.positionTolerance(bodyExtent),
    `expected nonzero error <= 0.5 deg and <= 0.01 m, got angle=${maxAngleErr} deg, pos=${maxPosErr} m`,
  );

  // 2. Equivalent, tighter, and clock-only demand.tolerance requests reuse the exact cached played record with 0 extra passes.
  const baseVisual = compiler.staging.motion({ staging: visualStaging.id });
  assert.ok(baseVisual.success);
  const afterBase: number = runs.length;
  const sameVisual = compiler.staging.motion({
    staging: visualStaging.id,
    demand: { tolerance: { distance: 0.01, angle: 0.5 } },
  });
  const tighterVisual = compiler.staging.motion({
    staging: visualStaging.id,
    demand: { tolerance: { distance: 0.001, angle: 0.1 } },
  });
  const clockOnlyVisual = compiler.staging.motion({
    staging: visualStaging.id,
    demand: { tolerance: { time: 0.05 } },
  });
  assert.deepEqual(sameVisual, baseVisual);
  assert.deepEqual(tighterVisual, baseVisual);
  assert.deepEqual(clockOnlyVisual, baseVisual);
  assert.equal(runs.length, afterBase);

  // 3. Editing authored base tolerance across the requested allowance invalidates and undo restores exact parity.
  const coarserAuthored = makeTurningStaging("visual-spin", { distance: 0.02, angle: 0.5, time: 0.001 });
  assert.ok(compiler.update(coarserAuthored).success);
  const afterCoarser = compiler.staging.motion({
    staging: visualStaging.id,
    demand: { tolerance: { distance: 0.01, angle: 0.5 } },
  });
  assert.ok(afterCoarser.success);
  using freshCoarser = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(freshCoarser.replace([coarserAuthored]).success);
  assert.deepEqual(
    afterCoarser,
    freshCoarser.staging.motion({
      staging: visualStaging.id,
      demand: { tolerance: { distance: 0.01, angle: 0.5 } },
    }),
  );
  assert.ok(compiler.update(visualStaging).success);
  assert.deepEqual(
    compiler.staging.motion({
      staging: visualStaging.id,
      demand: { tolerance: { distance: 0.01, angle: 0.5 } },
    }),
    baseVisual,
  );

  // 4. Report-first under capacity: 0 reacquires motion cleanly on compile and never retains stale motion after edit.
  using lowCap = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(lowCap.replace([visualStaging]).success);
  const rep = lowCap.staging.report({ staging: visualStaging.id });
  assert.ok(rep.success);
  const comp = lowCap.staging.compile({ staging: visualStaging.id });
  assert.ok(comp.success);
  assert.deepEqual(comp.value.motion, baseVisual.value);
  assert.ok(lowCap.update({ ...tightStaging, id: visualStaging.id }).success);
  const afterEditComp = lowCap.staging.compile({ staging: visualStaging.id });
  assert.ok(afterEditComp.success);
  assert.equal(
    afterEditComp.value.motion.curves.reduce((sum, c) => sum + c.times.length, 0),
    tightKnots,
  );
});

test("demand.point caps horizon, preserves sided limits across a cut, and trims prefix curves without breaking report or range guards (#8545)", (): void => {
  const trial = createBarrierStaging();
  const stagedCut: IAutoMovieStaging = {
    ...trial,
    id: "point-demand-cut",
    bodies: [trial.bodies[1]!],
    end: atMoment("k4"),
    statements: [
      momentAt("k0", 0),
      momentAt("k1", 1),
      momentAt("k2", 2),
      momentAt("k3", 3),
      momentAt("k4", 4),
      baseOf("stepped", "barrier", spanOf(atMoment("k0"), atMoment("k4")), [
        { at: atMoment("k0"), values: [{ of: "hinge", axis: "lift", value: 0, rate: 0 }] },
        { at: atMoment("k1"), values: [{ of: "hinge", axis: "lift", value: 3, rate: 0 }] },
        {
          at: atMoment("k2"),
          values: [{ of: "hinge", axis: "lift", value: 18, rate: 0, incoming: { value: 6, rate: 0 } }],
        },
        { at: atMoment("k3"), values: [{ of: "hinge", axis: "lift", value: 24, rate: 0 }] },
        { at: atMoment("k4"), values: [{ of: "hinge", axis: "lift", value: 30, rate: 0 }] },
      ]),
    ],
  };

  const sampleAt = (motion: IAutoMovieStagedMotion, second: number, side: "left" | "right") => {
    const prep = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(prep.success, JSON.stringify(prep.success ? null : prep.errors));
    const body = prep.value.read({ second, side, rates: true }).bodies[0]!;
    assert.equal(body.type, "present");
    return { value: body.values[0]!, rate: body.rates![0]! };
  };

  const executed: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") executed.push(name);
    },
  });
  assert.ok(compiler.replace([stagedCut]).success);

  const full = compiler.staging.motion({ staging: stagedCut.id });
  assert.ok(full.success, JSON.stringify(full.success ? null : full.errors));
  assert.deepEqual(full.value.interval, { start: 0, end: 4 });
  const fullCurvePieces = full.value.curves.reduce((sum, c) => sum + (c.times.length - 1), 0);
  const fullLeft = sampleAt(full.value, 2, "left");
  const fullRight = sampleAt(full.value, 2, "right");
  assert.ok(Math.abs(fullLeft.value - 6) < 1e-6 && Math.abs(fullLeft.rate) < 1e-6);
  assert.ok(Math.abs(fullRight.value - 18) < 1e-6 && Math.abs(fullRight.rate) < 1e-6);

  // Left-side point demand trims prefix curves strictly before seam and caps horizon at 2 s.
  const leftRes = compiler.staging.motion({
    staging: stagedCut.id,
    demand: { point: { second: 2, side: "left" } },
  });
  assert.ok(leftRes.success, JSON.stringify(leftRes.success ? null : leftRes.errors));
  assert.ok(leftRes.value.interval.start > 0, `expected trimmed prefix start > 0, got ${JSON.stringify(leftRes.value.interval)}`);
  assert.equal(leftRes.value.interval.end, 2);
  const leftCurvePieces = leftRes.value.curves.reduce((sum, c) => sum + (c.times.length - 1), 0);
  assert.ok(leftCurvePieces < fullCurvePieces, `expected fewer pieces (${leftCurvePieces} < ${fullCurvePieces})`);
  assert.deepEqual(sampleAt(leftRes.value, 2, "left"), fullLeft);

  // Right-side point demand across an interior cut preserves the outgoing limit without writing [0, 2) prefix.
  const rightRes = compiler.staging.motion({
    staging: stagedCut.id,
    demand: { point: { second: 2, side: "right" } },
  });
  assert.ok(rightRes.success, JSON.stringify(rightRes.success ? null : rightRes.errors));
  assert.ok(rightRes.value.interval.start >= 2, `expected right-side prefix trim >= 2, got ${JSON.stringify(rightRes.value.interval)}`);
  const rightCurvePieces = rightRes.value.curves.reduce((sum, c) => sum + (c.times.length - 1), 0);
  assert.ok(rightCurvePieces < fullCurvePieces, `expected fewer pieces (${rightCurvePieces} < ${fullCurvePieces})`);
  assert.deepEqual(sampleAt(rightRes.value, 2, "right"), fullRight);
  assert.notEqual(sampleAt(rightRes.value, 2, "right").value, fullLeft.value);

  // The default side is the outgoing limit here. At the finish it is incoming,
  // even when the caller asks for the right side.
  const repeats: string[][] = [];
  for (const second of [2, 4]) {
    const explicit = compiler.staging.motion({
      staging: stagedCut.id, demand: { point: { second, side: "right" } },
    });
    assert.ok(explicit.success);
    executed.length = 0;
    const implicit = compiler.staging.motion({ staging: stagedCut.id, demand: { point: { second } } });
    assert.deepEqual(implicit, explicit);
    repeats.push([...executed]);
  }
  // A point beyond an explicit prefix extends it, unlike a point-only request.
  const extended = compiler.staging.motion({
    staging: stagedCut.id, demand: { horizon: 1, point: { second: 2 } },
  });
  assert.ok(extended.success);
  assert.equal(extended.value.interval.start, 0);
  executed.length = 0;
  assert.deepEqual(compiler.staging.motion({
    staging: stagedCut.id, demand: { horizon: 2, point: { second: 2 } },
  }), extended);
  repeats.push([...executed]);
  assert.deepEqual(repeats, [[], [], []]);

  // Report and compile with demand.point keep full horizon-capped interval [0, 2] for complete report checks.
  const repRes = compiler.staging.report({
    staging: stagedCut.id,
    demand: { point: { second: 2, side: "left" } },
  });
  const compRes = compiler.staging.compile({
    staging: stagedCut.id,
    demand: { point: { second: 2, side: "left" } },
  });
  assert.ok(repRes.success, JSON.stringify(repRes.success ? null : repRes.errors));
  assert.ok(compRes.success, JSON.stringify(compRes.success ? null : compRes.errors));
  assert.deepEqual(compRes.value.report, repRes.value);
  assert.deepEqual(compRes.value.motion.interval, { start: 0, end: 2 });

  // Negative controls: non-finite and negative point seconds are rejected with a located range error.
  for (const badSecond of [-0.1, Number.NaN, Number.POSITIVE_INFINITY]) {
    const bad = compiler.staging.motion({
      staging: stagedCut.id,
      demand: { point: { second: badSecond, side: "left" } },
    });
    assert.equal(bad.success, false);
    assert.equal(bad.errors[0]?.kind, "range");
    assert.deepEqual(bad.errors[0]?.segments, ["demand", "point", "second"]);
  }
});
