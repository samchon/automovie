import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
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

const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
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
      { ...square, corners: square.corners.map((p) => AutoMovieGeometryVector3.scale(p, scale)) },
    ];
    const separate = preparePyramidSeparation(contacts);
    assert.ok(separate);
    let skipped: number = 0;
    for (const offset of [3, 0, 1, 1 + Number.EPSILON, -2, 0.4, 3]) {
      const line: IAutoMovieVector3 = { x: offset * scale, y: 0, z: 0 };
      const question: IBearingQuestion = {
        contacts,
        force: AutoMovieGeometryVector3.scale(normal, 100 * scale),
        height: 0,
        twist: 0,
        near: Number.EPSILON * scale,
      };
      const length: number = Math.max(...contacts[0]!.corners.map((p) => AutoMovieGeometryVector3.distance(p, line)));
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
    // The six equations answer a load that rounding leaves on the facet. One clearly beyond it, yet within the
    // residual band of the separator, reaches the cold solver.
    edge * (1 + 1e-9),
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

  const line: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };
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
      get corners(): readonly IAutoMovieVector3[] {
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

test.each([4, 8])("round support projects the same force at %i heights without a new search", (count): void => {
  const gravity = { x: 0, y: -9.81, z: 0 };
  const tolerance: number = 1e-3;
  const force = { x: 0, y: 100, z: 0 };
  const tilted = { ...force, x: 9 };
  const cases = [
    { force, twist: 0 },
    { force: { ...force, x: -0 }, twist: 0 },
    { force: tilted, twist: 0 },
    { force: { ...tilted, y: 80 }, twist: 0 },
    { force: { ...tilted, y: 80, z: 6 }, twist: 0 },
    { force: { ...tilted, y: 80, z: 6 }, twist: 1 },
    { force: { ...force, x: 90 }, twist: 0 },
    { force, twist: 0 },
  ];
  const heights: readonly number[] = [1, 0.5, -0.2, 1, 0, -0.2, 0.5, 1];
  const coplanarEvidence: { readonly index: number; readonly row: readonly number[] }[] = [];
  const steppedEvidence: number[][] = [];
  for (const incline of [0, 0.1]) {
    let reads: number = 0;
    const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x: 0, y: 1, z: -incline });
    const plate: Contact = {
      ...square, normal,
      corners: square.corners.map((point) => ({ ...point, y: incline * point.z })),
    };
    const counted: IAutoMovieVector3 = { ...normal, get x() { ++reads; return normal.x; } };
    const project = prepareRoundSupport([{ ...plate, normal: counted }], tolerance, false);
    const reader = prepareBearingReader([plate], gravity, tolerance);
    for (const [index, load] of cases.entries()) {
      const row: number[] = [];
      const moment = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.normalize(load.force), load.twist);
      for (const height of heights.slice(0, count)) {
        const before: number = reads;
        const actual = project({ force: { ...load.force }, twist: load.twist, height });
        row.push(reads - before);
        const expected = measureSupportRegion({ ...load, height, contacts: [plate], near: 0 }, tolerance, false);
        assert.deepEqual(actual, expected);
        assert.equal(actual.bears, index !== cases.length - 2);
        const about = { x: 2, y: height, z: -0.5 };
        const props = { force: load.force, moment };
        assert.deepEqual(
          reader.read(props, about),
          prepareBearingReader([plate], gravity, tolerance).read(props, about),
        );
      }
      coplanarEvidence.push({ index, row });
    }
    // Non-coplanar pair (two heights) exercises the round-cone search on every case's first height
    // and zero reads on every subsequent height.
    let steppedReads: number = 0;
    const upperPlate: Contact = {
      ...plate,
      relation: 1,
      corners: plate.corners.map((point) => ({ x: 0.5 * point.x, y: point.y + 0.2, z: 0.5 * point.z })),
    };
    const steppedCounted: IAutoMovieVector3 = { ...normal, get x() { ++steppedReads; return normal.x; } };
    const projectStepped = prepareRoundSupport([{ ...plate, normal: steppedCounted }, upperPlate], tolerance, false);
    for (const [index, load] of cases.entries()) {
      const row: number[] = [];
      for (const height of heights.slice(0, count)) {
        const before: number = steppedReads;
        const actual = projectStepped({ force: { ...load.force }, twist: load.twist, height });
        row.push(steppedReads - before);
        const expected = measureSupportRegion({ ...load, height, contacts: [plate, upperPlate], near: 0 }, tolerance, false);
        assert.deepEqual(actual, expected);
        assert.equal(actual.bears, index !== cases.length - 2);
      }
      steppedEvidence.push(row);
    }
  }
  assert.ok(
    coplanarEvidence.every(({ index, row: [first, ...rest] }) =>
      ((index === 5 || index === 6) ? first! > 0 : first === 0) && rest.every((one) => one === 0)),
    JSON.stringify(coplanarEvidence),
  );
  assert.ok(
    steppedEvidence.every(([first, ...rest]) => first! > 0 && rest.every((one) => one === 0)),
    JSON.stringify(steppedEvidence),
  );
});

test("pyramid separation still measures the round cone and preserves the worst miss after warm loads", (): void => {
  const gravity: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };
  const contacts: readonly Contact[] = [
    { ...square, corners: square.corners.map((p) => ({ ...p, y: 0.1 * p.z })) },
  ];
  const reader = prepareBearingReader(contacts, gravity, 1e-4, prepareBoundedSupportSolver());
  const original = prepareBoundedSupportSolver();
  const baseline = prepareBearingReader(contacts, gravity, 1e-4, (question, line) =>
    original(question, line),
  );
  const angle: number = Math.PI / 16;
  const forces: readonly IAutoMovieVector3[] = [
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
