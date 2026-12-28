import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsContactReading,
  AutoMovieKinematicsLoadReading,
  AutoMovieKinematicsMassSupport,
  AutoMovieKinematicsMotionPlaying as Playing,
  AutoMovieKinematicsSurfacePreparing,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { createBarrierStaging } from "../test/createBarrierStaging";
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
  const measured = Playing.prepare({ motion: { ...motion, curves } });
  const clean = Playing.prepare({ motion });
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
      const requests: Playing.IRead[] = [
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
      const all = Playing.prepare({ motion });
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
          const answer = Playing.state({ motion: { ...motion, curves }, second, side });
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
});
