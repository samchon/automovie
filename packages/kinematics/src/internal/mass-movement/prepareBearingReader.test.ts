import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { acceptStaged } from "../test/acceptStaged";
import type { IBearingReader } from "./IBearingReader";
import type { IMassLoad } from "./IMassLoad";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";

test.each([1, 1e200])("the friction sign is independent of force scale %s", (scale) => {
  const zero = { x: 0, y: 0, z: 0 };
  const plate: AutoMovieKinematicsMassSupport.IContact = {
    relation: 0, normal: { ...zero, y: 1 }, friction: 0.5,
    corners: [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x, y: 0, z }))),
    force: null, share: null, most: null, pull: null, habit: null,
  };
  const reader = prepareBearingReader([plate], { ...zero, y: -1 }, 1e-6);
  for (const exact of [false, true]) {
    const load = (x: number) => ({
      force: { x: x * scale, y: scale, z: scale / 4 }, moment: zero,
    });
    const inside = acceptStaged(reader.read(load(0.25), zero, exact));
    assert.ok(exact ? Math.abs(inside - 1) < 1e-6 : inside >= 0);
    assert.equal(acceptStaged(reader.read(load(0.5), zero, exact)), -Infinity);
  }
});

test("two collinear supports retain the same pressure segment across load changes and undo", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const gravity: IAutoMovieVector3 = { x: 0, y: -8, z: 0 };
  const contacts: AutoMovieKinematicsMassSupport.IContact[] = [-0.5, 0.5].map((x, relation) => ({
    relation, normal: { ...zero, y: 1 }, friction: relation === 0 ? 0.5 : 0.75,
    corners: [{ ...zero, x }], force: null, share: null, most: null, pull: null, habit: null,
  }));
  // At x, the rougher point bears 8 * (x + 0.5) N. Together the points
  // can give 5 + 2*x N of shear. The feasible segment has zero width.
  for (const pair of [contacts, [...contacts].reverse()]) {
    const reader = prepareBearingReader(pair, gravity, 1e-6, prepareBoundedSupportSolver());
    for (const shear of [5, 5.5, 6, -6, -5.5, -5, 5]) {
      const force = { ...zero, x: shear, y: 8 };
      const first = (Math.abs(shear) - 5) / 2;
      for (const x of [0, first, 0.5, first - 0.125, 0]) {
        const centre = { ...zero, x };
        const expected = Math.min(0, x - first);
        const full = acceptStaged(AutoMovieKinematicsMassSupport.measure({
          mass: 1, gravity, centre, acceleration: { ...zero, x: shear },
          turning: zero, force: zero, moment: zero, contacts: pair, tolerance: 1e-6, loads: false,
        }));
        assert.equal(full.reserve, expected);
        for (const exact of [false, true, false]) {
          const reserve = acceptStaged(reader.read({ force, moment: zero }, centre, exact));
          assert.equal(reserve, expected);
        }
      }
    }
  }
});

test("a point support uses the lever arm of the load for rounding, even at the origin", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const gravity: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  for (const scale of [1 / 16, 1, 8]) {
    const corner: IAutoMovieVector3 = scale === 1 ? zero : { x: 3, y: -2, z: 1 };
    const contact: AutoMovieKinematicsMassSupport.IContact = {
      normal: { x: 0, y: 1, z: 0 }, friction: 0.5, relation: 0, corners: [corner],
      force: null, share: null, most: null, pull: null, habit: null,
    };
    const tolerance: number = 1e-6 * scale;
    const reader: IBearingReader = prepareBearingReader([contact], gravity, tolerance);
    for (const height of [scale, 0, scale])
      for (const x of [Number.EPSILON, -1 / 8, 0, 1 / 8, -Number.EPSILON]) {
        const centre: IAutoMovieVector3 = { ...corner, y: corner.y + height };
        const force: IAutoMovieVector3 = { x, y: 1, z: 0 };
        const full = acceptStaged(AutoMovieKinematicsMassSupport.measure({
          mass: 1, gravity, centre, acceleration: { x, y: 0, z: 0 },
          turning: zero, force: zero, moment: zero, contacts: [contact], tolerance, loads: true,
        }));
        // At a height h the force line meets the plane h*x metres away.
        const miss: boolean = height > 0 && Math.abs(x) === 1 / 8;
        assert.equal(full.loads === null, miss);
        for (const exact of [false, true]) {
          const reserve: number = acceptStaged(reader.read({ force, moment: zero }, centre, exact));
          assert.equal(reserve < 0, miss);
          assert.ok(Math.abs(reserve - full.reserve) <= Number.EPSILON * scale);
          if (miss) assert.ok(Math.abs(reserve + height / 8) <= Number.EPSILON * scale);
        }
      }
  }
});

test("a diagonal force through a point imposes no yaw couple at any height", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const gravity: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };
  const contact: AutoMovieKinematicsMassSupport.IContact = {
    normal: { x: 0, y: 1, z: 0 }, friction: 0.5, relation: 0, corners: [zero],
    force: null, share: null, most: null, pull: null, habit: null,
  };
  const reader = prepareBearingReader([contact], gravity, 1e-6);
  for (const y of [0.1, 2.5, 0.1]) {
    for (const x of [1, -1, 0.75]) {
      const acceleration: IAutoMovieVector3 = { x, y: 0, z: 1.25 };
      const force: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(acceleration, gravity);
      const centre: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(force, y / force.y);
      const full = acceptStaged(AutoMovieKinematicsMassSupport.measure({
        mass: 1, gravity, centre, acceleration, turning: zero, force: zero, moment: zero,
        contacts: [contact], tolerance: 1e-6, loads: true,
      }));
      assert.ok(full.loads);
      assert.equal(full.reserve, 0);
      for (const exact of [true, false]) {
        assert.equal(acceptStaged(reader.read({ force, moment: zero }, centre, exact)), 0);
        const twist = { ...zero, y: 0.01 };
        assert.equal(acceptStaged(reader.read({ force, moment: twist }, centre, exact)), -Infinity);
      }
    }
  }
});

test.each([1, 4])("a yaw couple on a square of half-width %i preserves the reachable edge", (size: number): void => {
  const gravity: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const plate: AutoMovieKinematicsMassSupport.IContact = {
    normal: up, friction: 0.5, relation: 0, force: null, share: null, most: null, pull: null, habit: null,
    corners: [-size, size].flatMap((x: number): IAutoMovieVector3[] => [-size, size].map((z: number): IAutoMovieVector3 => ({ x, y: 0, z }))),
  };
  const tolerance: number = 1e-5 * size;
  const reader: IBearingReader = prepareBearingReader([plate], gravity, tolerance);
  // Equal opposite 0.05 N tangential forces on the loaded edge supply the couple.
  // This works across its middle half, so the feasible octagon contains the inscribed disk.
  const load: IMassLoad = { force: up, moment: { x: 0, y: 0.1 * size, z: 0 } };
  for (const x of [1, 1.2, 0, -1.2, -1, 0]) {
    const centre: IAutoMovieVector3 = { x: x * size, y: size, z: 0 };
    const expected: number = size * (1 - Math.abs(x));
    const exact: number = acceptStaged(reader.read(load, centre, true));
    const sign: number = acceptStaged(reader.read(load, centre, false));
    assert.ok(Math.abs(exact - expected) <= tolerance);
    if (expected >= 0) assert.ok(sign >= 0 && sign <= expected + tolerance);
    else assert.ok(Math.abs(sign - expected) <= tolerance);
  }
});

test.each([
  [0.5, 0],
  [1 / 1_048_576, 33_554_432],
  [32 * Number.EPSILON, 0],
] as const)("a yaw couple trims the same corner at friction %s and offset %s", (friction: number, offset: number): void => {
  const gravity: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plate: AutoMovieKinematicsMassSupport.IContact = {
    normal: up, friction, relation: 0, force: null, share: null, most: null, pull: null, habit: null,
    corners: [-1, 1].flatMap((x: number): IAutoMovieVector3[] => [-1, 1].map((z: number): IAutoMovieVector3 => ({ x: offset + x, y: 0, z }))),
  };
  const tolerance: number = 1e-5;
  const reader: IBearingReader = prepareBearingReader([plate], gravity, tolerance);
  const moment: IAutoMovieVector3 = { ...zero, y: friction / 2 };
  // At the top right corner the sum of horizontal and vertical setbacks
  // must be at least torque / friction. Both adjacent edges attain this cut.
  const centre: IAutoMovieVector3 = { x: offset + 1, y: 1, z: 1 };
  const expected: number = -0.5 / Math.sqrt(2);
  function measure(z: number): AutoMovieKinematicsMassSupport.ISupport {
    return acceptStaged(AutoMovieKinematicsMassSupport.measure({
      mass: 1, gravity, centre: { ...centre, z }, acceleration: zero,
      turning: moment, force: zero, moment: zero, contacts: [plate], tolerance, loads: true,
    }));
  }
  const corner: AutoMovieKinematicsMassSupport.ISupport = measure(1);
  const edge: AutoMovieKinematicsMassSupport.ISupport = measure(0);
  for (const reserve of [
    acceptStaged(reader.read({ force: up, moment }, centre, true)),
    acceptStaged(reader.read({ force: up, moment }, centre, false)),
    corner.reserve,
  ]) assert.ok(Math.abs(reserve - expected) <= tolerance, String(reserve));
  assert.equal(corner.loads, null);
  assert.ok(Math.abs(edge.reserve) <= tolerance);
  assert.deepEqual([...edge.binding], [plate.relation]);
  assert.ok(edge.loads);
  assert.ok(Math.abs(edge.loads[0]!.moment.y / friction - 0.5) <= tolerance);
});

test.each([null, 0, 10])("idle and loaded reads of a contact prescribing %s N agree with the same direct question", (force): void => {
  const gravity: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const contacts: readonly AutoMovieKinematicsMassSupport.IContact[] = [{
    relation: 4,
    normal: up,
    corners: [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x, y: 0, z }))),
    friction: 0.8,
    pull: null,
    most: null,
    share: null,
    force,
    habit: null,
  }];
  const reader = prepareBearingReader(contacts, gravity, 1e-6);
  for (const supported of [true, false, true, false]) {
    const load: IMassLoad = { force: supported ? AutoMovieGeometryVector3.scale(up, 10) : zero, moment: zero };
    const expected: number = supported ? (force === 0 ? -Infinity : 1) : (force === 10 ? -Infinity : Infinity);
    const direct: readonly number[] = [false, true].map((fall) =>
      acceptStaged(AutoMovieKinematicsMassSupport.measure({
        mass: 1,
        gravity,
        centre: up,
        acceleration: !supported && fall ? gravity : zero,
        turning: zero,
        force: !supported && !fall ? AutoMovieGeometryVector3.scale(up, 10) : zero,
        moment: zero,
        contacts,
        tolerance: 1e-6,
        loads: false,
      })).reserve,
    );
    const exact: readonly number[] = [
      acceptStaged(reader.read(load, up, true)),
      acceptStaged(prepareBearingReader(contacts, gravity, 1e-6).read(load, up, true)),
    ];
    const reduced: readonly number[] = [
      acceptStaged(reader.read(load, up, false)),
      acceptStaged(prepareBearingReader(contacts, gravity, 1e-6).read(load, up, false)),
    ];
    // A feasibility-only read may return a lower bound on a nonnegative reserve.
    assert.deepEqual([...direct, ...exact], [expected, expected, expected, expected], JSON.stringify({ force, supported }));
    for (const answer of reduced)
      if (expected < 0) assert.equal(answer, expected);
      else assert.ok(answer >= 0 && answer <= expected);
  }
});

test.each([2, 7])("a moving point beneath %i kg needs the moment of its force about the centre", (mass): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const gravity: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };
  const contact = (x: number): AutoMovieKinematicsMassSupport.IContact => ({
    relation: 1,
    normal: { x: 0, y: 1, z: 0 },
    corners: [{ x, y: 1, z: 0 }],
    friction: 0.5,
    pull: null,
    most: null,
    share: null,
    force: null,
    habit: null,
  });
  const original = contact(0);
  const tolerance: number = 1e-6;
  const same = prepareBearingReader([original], gravity, tolerance);
  for (const height of [0, 0.1, 0.2]) {
    const centre: IAutoMovieVector3 = { x: 0, y: 1 + height, z: 0 };
    for (const x of [0.75, -0.75, 0]) {
      const acceleration: IAutoMovieVector3 = { x, y: 0, z: 0 };
      const force: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(acceleration, gravity), mass);
      const arm: number = height * x / -gravity.y;
      for (const mode of ["upright", "turn", "offset"]) {
        const point = mode === "offset" ? contact(-arm) : original;
        const moment: IAutoMovieVector3 = mode === "turn" ? { x: 0, y: 0, z: height * force.x } : zero;
        const support = acceptStaged(AutoMovieKinematicsMassSupport.measure({
          mass, gravity, centre, acceleration, turning: moment, force: zero, moment: zero,
          contacts: [point], tolerance, loads: true,
        }));
        const expected: number = mode === "upright" ? -Math.abs(arm) : 0;
        const reader = point === original ? same : prepareBearingReader([point], gravity, tolerance);
        const label: string = JSON.stringify({ mass, height, x, mode, expected, support });
        for (const value of [
          support.reserve,
          acceptStaged(reader.read({ force, moment }, centre, true)),
          acceptStaged(reader.read({ force, moment }, centre, false)),
        ]) assert.ok(Math.abs(value - expected) <= tolerance, label);
        if (expected < 0) assert.equal(support.loads, null, label);
        else {
          assert.ok(support.loads && support.loads.length === 1, label);
          const load = support.loads[0]!;
          assert.ok(AutoMovieGeometryVector3.distance(load.force, force) <= tolerance, label);
          assert.ok(AutoMovieGeometryVector3.distance(load.point, point.corners[0]!) <= tolerance, label);
          assert.ok(AutoMovieGeometryVector3.length(load.moment) <= tolerance, label);
        }
      }
    }
  }
});

test("fixed contacts change frame only for forces across or against gravity", (): void => {
  const gravity: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };
  const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x: 0.2, y: 1, z: 0 });
  const floor: AutoMovieKinematicsMassSupport.IContact = {
    relation: 0,
    normal,
    corners: [
      { x: -1, y: 0.2, z: -1 },
      { x: 1, y: -0.2, z: -1 },
      { x: 1, y: -0.2, z: 1 },
      { x: -1, y: 0.2, z: 1 },
    ],
    friction: 0.6,
    pull: null,
    most: null,
    share: null,
    force: null,
    habit: null,
  };
  let turns: number = 0;
  const reader = prepareBearingReader(
    [{ ...floor, get normal(): IAutoMovieVector3 { ++turns; return normal; } }],
    gravity,
    1e-3,
    prepareBoundedSupportSolver(),
  );
  const loads: readonly IMassLoad[] = [
    { force: { x: 0, y: 20, z: 0 }, moment: { x: 0, y: 1, z: 0 } },
    { force: { x: 1, y: 20, z: 0 }, moment: { x: 0, y: -2, z: 0 } },
    { force: { x: 1, y: -1, z: 0 }, moment: { x: 0, y: 1, z: 0 } },
  ];
  const outside: IAutoMovieVector3 = { x: 3, y: 0.4, z: 0.5 };
  const expected = loads.map((load) =>
    prepareBearingReader([floor], gravity, 1e-3).read(load, outside),
  );
  for (const index of [1, 0, 2, 0, 1, 1]) {
    const before: number = turns;
    const result = reader.read(loads[index]!, outside, false);
    const exact = expected[index]!;
    assert.ok(result.success && exact.success && result.value < 0);
    // Both tell a distance to within the tolerance, one from the outline and one from the nearest place.
    assert.ok(result.value === exact.value || Math.abs(result.value - exact.value) <= 1e-3);
    if (index === 2) assert.ok(turns > before);
    else assert.equal(turns, before);
  }
});
