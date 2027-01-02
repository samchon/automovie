import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsOpeningClearance } from "../index";
import { playStated } from "../internal/test/playStated";
import { createBlockRig } from "../internal/test/trial/createBlockRig";

test.each(["whole", "each"] as const)("%s keeps the upper endpoint of an opening gap between floats", (until) => {
  const block = (id: string, x: number) =>
    createBlockRig({ id, half: { x, y: 0.125, z: 0.125 }, mass: 1, sites: [] });
  const { motion } = playStated({
    end: 1, statements: [],
    bodies: [
      { id: "traveler", rig: block("crate", 0.125), place: [1, 0, 0] },
      { id: "door", rig: block("gate", 0.125 - 2 ** -56), place: [0, 0, 0] },
    ],
  });
  const result = AutoMovieKinematicsOpeningClearance.prepare()({
    motion, numbers: new Map(motion.bodies.map(({ id }, i) => [id, i])), until,
    input: { path: ["gap"], bodies: ["traveler"], from: 0, to: 1, gap: 0.8 },
    opening: { body: "door", rests: [] },
    report: (issue) => { throw new Error(issue.reason); },
  });
  // The exact clearance is 0.75 + 2^-56. The nearest float rounds down.
  assert.ok(result.blocked.length > 0);
  for (const piece of result.blocked) assert.ok(piece.gapUpperBound > 0.75 && piece.gapUpperBound < 0.8);
});

test.each(["whole", "each"] as const)("%s distinguishes a strict opening breach from an exact tie at the same upper bound", (until) => {
  const ball = (id: string, radius: number) => {
    const rig = createBlockRig({ id, half: { x: radius, y: radius, z: radius }, mass: 1, sites: [] });
    const link = rig.links[0]!;
    const box = link.solids[0]!;
    assert.ok(box.kind === "box");
    const { id: name, material, transform } = box;
    const solid: IAutoMovieRigSolid = { id: name, material, transform, kind: "sphere", radius };
    return { ...rig, links: [{ ...link, solids: [solid] }] };
  };
  for (const extra of [0, 2 ** -55]) {
    const { motion } = playStated({
      end: 1, statements: [],
      bodies: [
        { id: "traveler", rig: ball("ball", 0.875), place: [0, 0, 0] },
        { id: "door", rig: ball("stop", 0.125 + extra), place: [2, 0, 0] },
      ],
    });
    const result = AutoMovieKinematicsOpeningClearance.prepare()({
      motion, numbers: new Map(motion.bodies.map(({ id }, i) => [id, i])), until,
      input: { path: ["gap"], bodies: ["traveler"], from: 0, to: 1, gap: 1 },
      opening: { body: "door", rests: [] },
      report: (issue) => { throw new Error(issue.reason); },
    });
    assert.deepEqual(result.errors, []);
    assert.equal(result.blocked.length > 0, extra > 0);
    for (const piece of result.blocked) {
      assert.equal(piece.gapUpperBound, 1);
      assert.equal(piece.gapUpperBoundExclusive, true);
    }
  }
});

test.each(["whole", "each"] as const)("%s preserves stationary strict equality and moving endpoint evidence in either order", (until) => {
  const sphere = (id: string, radius: number) => {
    const rig = createBlockRig({ id, half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
    const link = rig.links[0]!;
    const box = link.solids[0]!;
    assert.ok(box.kind === "box");
    const { material, transform } = box;
    const solid: IAutoMovieRigSolid = { id, material, transform, kind: "sphere", radius };
    return { ...rig, links: [{ ...link, solids: [solid] }] };
  };
  for (const reverse of [false, true])
    for (const travel of [0, 1, -1])
      for (const extra of [0, 2 ** -55]) {
        const { motion } = playStated({
          end: 1, statements: [], bodies: [
            { id: "large", rig: sphere("large", 0.875), place: [0, 0, 0] },
            { id: "small", rig: sphere("small", 0.125 + extra), place: [[travel < 0 ? 3 : 2, travel], 0, 0] },
          ],
        });
        const [a, b] = reverse ? ["small", "large"] as const : ["large", "small"] as const;
        const result = AutoMovieKinematicsOpeningClearance.prepare()({
          motion, numbers: new Map(motion.bodies.map(({ id }, index) => [id, index])), until,
          input: { path: ["contact"], bodies: [a], from: 0, to: 1, gap: 1 },
          opening: { body: b, rests: [] }, report: (issue) => assert.fail(issue.reason),
        });
        assert.deepEqual(result.errors, []);
        if (extra === 0 || travel < 0) {
          assert.deepEqual(result.points ?? [], []);
          assert.deepEqual(result.blocked, []);
          if (travel === 0) assert.deepEqual(result.undecided, []);
          if (travel < 0 && extra > 0)
            assert.ok(result.undecided.some(({ start, end }) => start < 1 && end === 1));
        } else if (travel === 0) {
          assert.deepEqual(result.blocked.map(({ start, end, pair }) => [start, end, pair]), [[0, 1, [a, b]]]);
          assert.deepEqual(result.undecided, []);
        } else {
          assert.deepEqual(result.points?.map(({ start, end, pair, gapUpperBoundExclusive }) =>
            [start, end, pair, gapUpperBoundExclusive]), [[0, 0, [a, b], true]]);
          assert.ok(result.undecided.some(({ start, end }) => start === 0 && end > 0));
          assert.deepEqual(result.blocked, []);
        }
      }
});

test.each(["whole", "each"] as const)("%s retains the central blocked duration between padded edges and admits only incoming witnesses", (until) => {
  const half = { x: 0.125, y: 0.125, z: 0.125 };
  const rig = createBlockRig({ id: "box", half, mass: 1, sites: [] });
  const measure = AutoMovieKinematicsOpeningClearance.prepare();
  const request = (start: number, speed: number): AutoMovieKinematicsOpeningClearance.IProps => {
    const { motion } = playStated({
      end: 1, statements: [], bodies: [{ id: "traveler", rig, place: [[start, speed], 0, 0] }],
    });
    return {
      motion, numbers: new Map([["traveler", 0]]), until,
      input: { path: ["door"], bodies: ["traveler"], from: 0, to: 1, gap: 0.25 },
      opening: { body: null, rests: [{ id: "post", solids: rig.links[0]!.solids }] },
      report: (issue) => assert.fail(issue.reason),
    };
  };
  // The centers are less than two half widths plus the requested gap apart
  // precisely when |2t - 1| < 1/2. Neither boundary is a strict witness.
  const crossing = request(-1, 2);
  const middle = measure(crossing);
  assert.deepEqual(middle.errors, []);
  assert.ok(middle.blocked.some(({ start, end }) => start <= 0.5 && end > 0.5));
  for (const { start, end } of middle.blocked)
    assert.ok(start > 0.25 && start < end && end <= 0.75);
  for (const { start } of middle.points ?? []) assert.ok(start > 0.25 && start < 0.75);
  // Separation decreases from 3/16 to 1/16. Its infimum is not attained
  // on this clock, so the right endpoint cannot supply the reported witness.
  const decreasing = measure(request(0.4375, -0.125));
  assert.deepEqual(decreasing.errors, []);
  assert.deepEqual(decreasing.undecided, []);
  let cursor = 0;
  for (const piece of decreasing.blocked) {
    assert.equal(piece.start, cursor);
    assert.ok(piece.end > cursor);
    assert.ok(piece.gapUpperBound > 0.0625 && piece.gapUpperBound < 0.25);
    cursor = piece.end;
  }
  assert.equal(cursor, 1);
  const terminal = measure(request(0.625, -0.125));
  assert.deepEqual(terminal.errors, []);
  assert.deepEqual(terminal.blocked, []);
  assert.deepEqual(terminal.points ?? [], []);
  assert.deepEqual(measure(crossing), middle);
  assert.deepEqual(AutoMovieKinematicsOpeningClearance.prepare()(crossing), middle);
});

test.each(["whole", "each"] as const)("%s orders tied blockers by declaration and excludes the outgoing endpoint", (until) => {
  const half = { x: 0.125, y: 0.125, z: 0.125 };
  const rig = createBlockRig({ id: "case", half, mass: 1, sites: [] });
  const { motion } = playStated({
    end: 1, statements: [], bodies: [{ id: "case", rig, place: [0.5, 0, 0] }],
  });
  const measure = AutoMovieKinematicsOpeningClearance.prepare();
  const read = (names: string[]) => measure({
    motion, numbers: new Map([["case", 0]]), until,
    input: { path: ["case"], bodies: ["case"], from: 0, to: 1, gap: 0.5 },
    opening: { body: null, rests: names.map((id) => ({ id, solids: rig.links[0]!.solids })) },
    report: (issue) => assert.fail(issue.reason),
  });
  const first = read(["z", "a"]);
  assert.deepEqual(first.blocked.map(({ order, pair }) => [order, pair[1]]), [[0, "z"], [1, "a"]]);
  assert.deepEqual(read(["a", "z"]).blocked.map(({ order, pair }) => [order, pair[1]]), [[0, "a"], [1, "z"]]);
  assert.deepEqual(read(["z", "a"]), first);
  assert.ok((first.points ?? []).every(({ start }) => start < 1));
});

test.each([8, 16])("%i opening requests share extents and keep crossings separate by traveler and time", (count) => {
  const half = { x: 0.25, y: 0.25, z: 0.25 };
  const crate = createBlockRig({ id: "box", half, mass: 1, sites: [] });
  const stop = createBlockRig({ id: "post", half, mass: null, sites: [] });
  const { motion } = playStated({
    end: 1,
    statements: [],
    bodies: [
      { id: "cross", rig: crate, place: [[-2, 4], 0, 0] },
      { id: "beside", rig: crate, place: [[-2, 4], 2, 0] },
    ],
  });
  const numbers = new Map(motion.bodies.map(({ id }, i) => [id, i]));
  let reads = 0;
  const request: AutoMovieKinematicsOpeningClearance.IProps = {
    motion, numbers, until: "each",
    input: { path: ["gap"], bodies: ["cross"], from: 0, to: 1, gap: 0.1 },
    opening: { body: null, rests: [{ id: "wall", solids: stop.links[0]!.solids }] },
    bounds: () => { ++reads; return undefined; },
    report: (issue) => { throw new Error(issue.reason); },
  };
  const measure = AutoMovieKinematicsOpeningClearance.prepare();
  assert.equal(reads, 0);
  const first = measure(request);
  assert.equal(first.admitted, true);
  assert.deepEqual(first.errors, []);
  assert.ok(first.blocked.some(({ start, end }) => start <= 0.5 && end >= 0.5));
  assert.deepEqual(first.blocked[0]!.pair, ["cross", "wall"]);
  const initial = reads;
  assert.equal(initial, 2);
  for (let i = 0; i < count; ++i) {
    const until = i % 2 ? "whole" : "each";
    const result = measure({ ...request, until });
    assert.ok(result.blocked.length > 0);
    assert.deepEqual(result.blocked[0]!.pair, ["cross", "wall"]);
    const clear = measure({ ...request, until, input: { ...request.input, to: 0.1 } });
    assert.deepEqual(clear.blocked, []);
    assert.deepEqual(clear.undecided, []);
  }
  assert.equal(reads, initial);
  const other = measure({ ...request, input: { ...request.input, bodies: ["beside"] } });
  assert.deepEqual(other.blocked, []);
  assert.deepEqual(other.undecided, []);
  assert.deepEqual(measure(request), first);
  const before = reads;
  assert.deepEqual(AutoMovieKinematicsOpeningClearance.prepare()(request), first);
  assert.equal(reads - before, initial);
});

test.each([8, 16])("%i moving door requests reuse supplied bounds through edits and undo", (count) => {
  const half = { x: 0.25, y: 0.25, z: 0.25 };
  const box = (id: string) => createBlockRig({ id, half, mass: 1, sites: [] });
  const { motion } = playStated({
    end: 1, statements: [],
    bodies: [
      { id: "traveler", rig: box("crate"), place: [[-1, 2], 0, 0] },
      { id: "door", rig: box("gate"), place: [0, [1, -2], 0] },
      { id: "far", rig: box("other"), place: [0, [3, -1], 0] },
    ],
  });
  const numbers = new Map(motion.bodies.map(({ id }, i) => [id, i]));
  const prepared = new Map(motion.bodies.map(({ rig }) => {
    const solid = rig.rig.links[0]!.solids[0]!;
    assert.ok(solid.kind === "box");
    return [solid, AutoMovieGeometryPhysics.preparePhysicalShapeBounds(solid)] as const;
  }));
  let reads = 0;
  let evaluations = 0;
  const request: AutoMovieKinematicsOpeningClearance.IProps = {
    motion, numbers, until: "each",
    input: { path: ["gap"], bodies: ["traveler"], from: 0, to: 1, gap: 0.1 },
    opening: { body: "door", rests: [] },
    bounds: (solid) => {
      assert.ok(solid.kind === "box");
      const evaluate = prepared.get(solid);
      assert.ok(evaluate);
      ++reads;
      return (frame) => { ++evaluations; return evaluate(frame); };
    },
    report: (issue) => { throw new Error(issue.reason); },
  };
  const measure = AutoMovieKinematicsOpeningClearance.prepare();
  assert.deepEqual([reads, evaluations], [0, 0]);
  const first = measure(request);
  assert.deepEqual(first.blocked[0]!.pair, ["traveler", "door"]);
  assert.deepEqual([reads, evaluations], [2, 2]);
  const edit = { ...request, opening: { body: "far", rests: [] } };
  const clear = measure(edit);
  assert.ok(clear.admitted && clear.minimumLowerBound >= request.input.gap);
  for (let i = 0; i < count; ++i) {
    assert.deepEqual(measure(request), first);
    assert.deepEqual(measure(edit), clear);
  }
  assert.deepEqual([reads, evaluations], [3, 3]);
  const fresh = AutoMovieKinematicsOpeningClearance.prepare();
  assert.deepEqual(fresh(edit), clear);
  assert.deepEqual(fresh(request), first);
  assert.deepEqual([reads, evaluations], [6, 6]);
});

test.each([8, 16])("%i gap edits reuse both sides of a moving door handover", (count) => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const { motion } = playStated({
    end: 1, statements: [],
    bodies: [
      { id: "traveler", rig, place: [[-1, 2], 0, 0] },
      { id: "early", rig, place: [0, 2, 0] },
      { id: "late", rig, place: [0.5, 0.4, 0] },
      { id: "door", rig, by: { body: "early", relation: "hold" } },
    ],
  });
  const gate = motion.bodies[3]!;
  const held = gate.placements[0]!;
  assert.ok(held.type === "held");
  const reads = [0, 0];
  const placements = [0, 1].map((i) => ({
    ...held, interval: { start: i / 2, end: (i + 1) / 2 }, body: i + 1,
    get place() { reads[i] = reads[i]! + 1; return held.place; },
  }));
  const request: AutoMovieKinematicsOpeningClearance.IProps = {
    motion: { ...motion, bodies: [...motion.bodies.slice(0, 3), { ...gate, placements }] },
    numbers: new Map(motion.bodies.map(({ id }, i) => [id, i])),
    opening: { body: "door", rests: [] }, until: "each",
    input: { path: ["gap"], bodies: ["traveler"], from: 0, to: 1, gap: 0.1 },
    report: (issue) => { throw new Error(issue.reason); },
  };
  const measure = AutoMovieKinematicsOpeningClearance.prepare();
  assert.deepEqual(reads, [0, 0]);
  const clear = measure(request);
  assert.ok(clear.admitted && clear.minimumLowerBound >= 0.1);
  assert.deepEqual(reads, [1, 1]);
  const wider = { ...request, input: { ...request.input, gap: 0.3 } };
  const blocked = measure(wider);
  assert.ok(blocked.blocked.some(({ start, end }) => start >= 0.5 && start <= 0.75 && end >= 0.75));
  for (let i = 0; i < count; ++i) {
    assert.deepEqual(measure(request), clear);
    assert.deepEqual(measure(wider), blocked);
  }
  assert.deepEqual(reads, [1, 1]);
  const fresh = AutoMovieKinematicsOpeningClearance.prepare();
  assert.deepEqual(fresh(wider), blocked);
  assert.deepEqual(fresh(request), clear);
  assert.deepEqual(reads, [2, 2]);
});

test("failed opening preparation reports all findings in order at the current location after repair and undo", () => {
  const rig = createBlockRig({ id: "load", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
  const { motion } = playStated({
    end: 1, statements: [], bodies: [{ id: "cross", rig, place: [[-2, 4], 0, 0] }],
  });
  const solid = rig.links[0]!.solids[0]!;
  assert.ok(solid.kind === "box");
  const invalid: readonly IAutoMovieRigSolid[] = ["left", "right"].map((id) => ({
    ...solid, id, kind: "hull", points: [],
  }));
  const fixed: readonly IAutoMovieRigSolid[] = [{ ...solid, kind: "cylinder", radius: 0.2, halfLength: 0.2 }];
  const reports: unknown[] = [];
  let reads = 0;
  const request = (solids: readonly IAutoMovieRigSolid[], at: string): AutoMovieKinematicsOpeningClearance.IProps => ({
    motion, numbers: new Map([["cross", 0]]), until: "whole",
    input: { path: [at], bodies: ["cross"], from: 0, to: 1, gap: 0.1 },
    opening: { body: null, rests: [{ id: "post", solids }] },
    bounds: (one) => { assert.equal(one.kind, "box"); ++reads; return undefined; },
    report: (issue) => {
      reports.push(issue.value);
      return {
        ...issue, domain: "compiler", severity: "error", producer: "opening",
        path: `$.${at}`, segments: [at], sources: [], iterations: [],
      };
    },
  });
  const measure = AutoMovieKinematicsOpeningClearance.prepare();
  const failed = measure(request(invalid, "before"));
  assert.deepEqual(failed.errors.map(({ path, value }) => [path, value]), [["$.before", "left"], ["$.before", "right"]]);
  assert.equal(failed.admitted, false);
  assert.equal(failed.minimumLowerBound, Infinity);
  assert.deepEqual([failed.blocked, failed.undecided], [[], []]);
  assert.equal(reads, 0);
  const repaired = measure(request(fixed, "valid"));
  assert.ok(repaired.admitted && repaired.blocked.length > 0);
  // The cylinder and box both extend 0.2 along x. At x = -2 + 4t
  // the physical 0.1 gap is missed exactly inside (3/8, 5/8).
  assert.ok(repaired.blocked.some(({ start, end }) => start <= 0.5 && end > 0.5));
  for (const { start, end } of repaired.blocked)
    assert.ok(start >= 0.375 && start < end && end <= 0.625);
  assert.deepEqual(repaired.errors, []);
  assert.equal(reads, 1);
  assert.deepEqual(reports, ["left", "right"]);
  const undo = request(invalid, "after");
  const restored = measure(undo);
  assert.deepEqual(restored.errors.map(({ path }) => path), ["$.after", "$.after"]);
  assert.deepEqual(restored, AutoMovieKinematicsOpeningClearance.prepare()(undo));
  assert.deepEqual(reports, ["left", "right", "left", "right", "left", "right"]);
  assert.equal(reads, 1);
});
