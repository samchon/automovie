import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";
import { measureSupportRegion } from "./measureSupportRegion";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedProgram } from "./prepareBoundedProgram";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { preparePyramidSeparation } from "./preparePyramidSeparation";
import { prepareRoundSupport } from "./prepareRoundSupport";

type Contact = AutoMovieKinematicsMassSupport.IContact;

const normal: Vector = { x: 0, y: 1, z: 0 };
const centre: Vector = { x: 0, y: 0, z: 0 };
const square: Contact = {
  relation: 0,
  normal,
  friction: 0.5,
  corners: [
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0, z: 1 },
  ],
  habit: null,
  pull: null,
  most: null,
  share: null,
  force: null,
};

test("a strict pyramid separator skips cold solves only beyond the residual band", (): void => {
  const program = prepareBoundedProgram(0);
  for (const scale of [0.125, 1, 64]) {
    const contacts: readonly Contact[] = [
      { ...square, corners: square.corners.map((p) => V.scale(p, scale)) },
    ];
    const separate = preparePyramidSeparation(contacts);
    assert.ok(separate);
    let skipped: number = 0;
    for (const offset of [3, 0, 1, 1 + Number.EPSILON, -2, 0.4, 3]) {
      const line: Vector = { x: offset * scale, y: 0, z: 0 };
      const question: IBearingQuestion = {
        contacts,
        force: V.scale(normal, 100 * scale),
        height: 0,
        twist: 0,
        near: Number.EPSILON * scale,
      };
      const length: number = Math.max(...contacts[0]!.corners.map((p) => V.distance(p, line)));
      const ready = program(question, line, length, null);
      assert.ok(ready);
      const outside: boolean = separate(ready.matrix, ready.system.upper);
      const baseline: boolean = prepareBoundedSupportSolver()(question, line);
      if (outside) {
        ++skipped;
        assert.equal(baseline, false);
      }
      if (Math.abs(offset) <= 1 + Number.EPSILON) assert.equal(outside, false);
    }
    assert.equal(skipped, 3);
  }
});

test("unsupported laws and rank-deficient point pairs keep the original solver", (): void => {
  for (const change of [
    { normal: null }, { friction: null }, { friction: Infinity }, { friction: 0 },
    { pull: 1 }, { pull: Infinity }, { most: 4 }, { share: 0.25 }, { force: 4 },
    { slides: { against: { x: 1, y: 0, z: 0 }, friction: 0.3 } },
    { passes: { along: normal, least: 0, most: 10 } },
  ]) assert.equal(preparePyramidSeparation([square, { ...square, ...change }]), null);
  assert.equal(preparePyramidSeparation([{ ...square, corners: square.corners.slice(0, 2) }]), null);
});

test("a strict pyramid separator leaves facet neighbours and tiny rows to the cold solver", (): void => {
  const program: ReturnType<typeof prepareBoundedProgram> = prepareBoundedProgram(0);
  const angle: number = Math.PI / 16;
  const edge: number = 50 * AutoMovieGeometryMath.cos(angle);
  const contacts: readonly Contact[] = [square];
  const separate: ReturnType<typeof preparePyramidSeparation> = preparePyramidSeparation(contacts);
  assert.ok(separate);
  const solver: ReturnType<typeof prepareBoundedSupportSolver> = prepareBoundedSupportSolver();
  let checked: number = 0;
  let excluded: number = 0;
  for (const magnitude of [
    0, 0,
    AutoMovieGeometryMath.adjacentFloat64(edge, false),
    edge,
    AutoMovieGeometryMath.adjacentFloat64(edge, true),
    49.8, 0,
  ]) {
    const question: IBearingQuestion = {
      contacts,
      force: {
        x: magnitude * AutoMovieGeometryMath.cos(angle),
        y: 100,
        z: magnitude * AutoMovieGeometryMath.sin(angle),
      },
      height: 0,
      twist: 0,
      near: Number.EPSILON,
    };
    const actual: boolean = solver(question, centre, (matrix, bounds): boolean => {
      ++checked;
      const outside: boolean = separate(matrix, bounds);
      if (outside) {
        ++excluded;
        assert.equal(magnitude, 49.8);
      }
      return outside;
    });
    assert.equal(actual, prepareBoundedSupportSolver()(question, centre));
  }
  assert.equal(excluded, 1);
  assert.ok(checked > excluded && checked < 7);

  const line: Vector = { x: 3, y: 0, z: 0 };
  const tiny: IBearingQuestion = {
    contacts,
    force: { x: Number.MIN_VALUE, y: 1, z: 0 },
    height: 0,
    twist: 0,
    near: Number.EPSILON,
  };
  const ready: ReturnType<typeof program> = program(tiny, line, Math.sqrt(17), null);
  assert.ok(ready);
  assert.equal(separate(ready.matrix, ready.system.upper), false);
  assert.equal(solver(tiny, line, separate), prepareBoundedSupportSolver()(tiny, line));
});

test("fixed contacts change frame independently of round load and witness searches", (): void => {
  let reads: number = 0;
  const prepare = (friction: number): ReturnType<typeof prepareRoundSupport> =>
    prepareRoundSupport([{
      ...square,
      friction,
      get corners(): readonly Vector[] {
        ++reads;
        return square.corners;
      },
    }], 1e-3, true);
  const rough: ReturnType<typeof prepareRoundSupport> = prepare(0.5);
  assert.equal(reads, 1);
  const smooth: ReturnType<typeof prepareRoundSupport> = prepare(0.2);
  assert.equal(reads, 2);
  for (const x of [0, 30, 0, 30]) {
    const question: IBearingQuestion = {
      contacts: [square], force: { x, y: 100, z: 0 }, twist: 0, height: 0.5, near: 0,
    };
    const region: ILoadRegion = rough(question);
    assert.deepEqual(region, measureSupportRegion(question, 1e-3));
    assert.ok(region.bears && region.corners.length > 0);
    for (const corner of region.corners) assert.deepEqual(corner.bearers, [0]);
    assert.equal(smooth(question).bears, x === 0);
    assert.equal(reads, 2);
  }
});

test("pyramid separation still measures the round cone and preserves the worst miss after warm loads", (): void => {
  const gravity: Vector = { x: 0, y: -9.81, z: 0 };
  const contacts: readonly Contact[] = [
    { ...square, corners: square.corners.map((p) => ({ ...p, y: 0.1 * p.z })) },
  ];
  const reader = prepareBearingReader(contacts, gravity, 1e-4, prepareBoundedSupportSolver());
  const original = prepareBoundedSupportSolver();
  const baseline = prepareBearingReader(contacts, gravity, 1e-4, (question, line) =>
    original(question, line),
  );
  const angle: number = Math.PI / 16;
  const forces: readonly Vector[] = [
    { x: 1, y: 100, z: 3 },
    { x: 49.8 * AutoMovieGeometryMath.cos(angle), y: 100, z: 49.8 * AutoMovieGeometryMath.sin(angle) },
    { x: 51, y: 100, z: 0 },
  ];
  for (const order of [[0, 1, 2], [2, 1, 0], [1, 0, 2]]) {
    let worst: number = Infinity;
    let at: number = -1;
    for (const i of order) {
      const load = { force: forces[i]!, moment: centre };
      const result = reader.read(load, centre, false);
      assert.deepEqual(result, baseline.read(load, centre, false));
      assert.ok(result.success);
      if (i === 1) assert.ok(result.value >= 0);
      if (result.value < worst) {
        worst = result.value;
        at = i;
      }
    }
    assert.equal(at, 2);
    assert.equal(worst, -Infinity);
  }
});
