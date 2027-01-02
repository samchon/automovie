import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { standCurve } from "../curve-writing/standCurve";
import type { IMovement } from "../leg-solving/IMovement";
import { bindWeights } from "../leg-solving/bindWeights";
import { supportAtRest } from "../mass-leading/supportAtRest";
import { supportsAt } from "../mass-leading/supportsAt";
import { bindPasses } from "../test/bindPasses";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { relateBodies } from "../test/relateBodies";
import { atMoment } from "../test/trial/atMoment";
import { watchHost } from "../test/watchHost";
import { limitsOfLoad } from "./limitsOfLoad";
import { placeContactAt } from "./placeContactAt";
import { placeStretchContacts } from "./placeStretchContacts";
import { preparePhaseContacts } from "./preparePhaseContacts";
import { prepareReserveReader } from "./prepareReserveReader";
import { readContactAt } from "./readContactAt";
import { takeRelationSide } from "./takeRelationSide";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function square(half: number): IAutoMovieRigSurface {
  return {
    type: "patch",
    outline: [
      { x: -half, z: -half },
      { x: half, z: -half },
      { x: half, z: half },
      { x: -half, z: half },
    ],
  };
}

function slab(
  id: string,
  surface: IAutoMovieRigSurface,
  material: IAutoMovieRigMaterial = { id, friction: 0.6 },
  extraSites: readonly IAutoMovieRigSite[] = [],
): IAutoMovieRig {
  return {
    type: "rig",
    id,
    materials: [material],
    links: [
      {
        id: "slab",
        mass: {
          mass: 2,
          centre: { x: 0, y: 0, z: 0 },
          moments: { x: 1, y: 1, z: 1 },
          products: { x: 0, y: 0, z: 0 },
        },
        solids: [],
      },
    ],
    sites: [
      {
        id: "face",
        on: { type: "link", id: "slab", frame: ORIGIN },
        surface,
        material: material.id,
      },
      ...extraSites,
    ],
  };
}

function makeSegmentedCurves(
  body: number,
  knots: readonly number[],
  posAt: (t: number) => readonly [number, number, number],
  velAt: (t: number) => readonly [number, number, number],
  rotAt?: (t: number) => readonly [number, number, number, number],
  rotVelAt?: (t: number) => readonly [number, number, number, number],
  holder: number = -1,
): IAutoMovieResolvedPieces {
  const segCount: number = knots.length - 1;
  const placeCoeffs: number[] = [];
  const attCoeffs: number[] = [];
  for (let i: number = 0; i < segCount; ++i) {
    const t0: number = knots[i]!;
    const t1: number = knots[i + 1]!;
    const h: number = t1 - t0;
    const p0 = posAt(t0);
    const v0 = velAt(t0);
    const p1 = posAt(t1);
    const v1 = velAt(t1);
    for (let axis: number = 0; axis < 3; ++axis) {
      const a: number = p0[axis]!;
      const b: number = v0[axis]!;
      const dp: number = p1[axis]! - a;
      const c: number = (3 * dp - (2 * b + v1[axis]!) * h) / (h * h);
      const d: number = (-2 * dp + (b + v1[axis]!) * h) / (h * h * h);
      placeCoeffs.push(a, b, c, d);
    }
    const q0 = rotAt ? rotAt(t0) : ([0, 0, 0, 1] as const);
    const qv0 = rotVelAt ? rotVelAt(t0) : ([0, 0, 0, 0] as const);
    const q1 = rotAt ? rotAt(t1) : ([0, 0, 0, 1] as const);
    const qv1 = rotVelAt ? rotVelAt(t1) : ([0, 0, 0, 0] as const);
    for (let axis: number = 0; axis < 4; ++axis) {
      const a: number = q0[axis]!;
      const b: number = qv0[axis]!;
      const dq: number = q1[axis]! - a;
      const c: number = (3 * dq - (2 * b + qv1[axis]!) * h) / (h * h);
      const d: number = (-2 * dq + (b + qv1[axis]!) * h) / (h * h * h);
      attCoeffs.push(a, b, c, d);
    }
  }
  const times: Float64Array = Float64Array.from(knots);
  const place: IAutoMovieStagedCurve = {
    kind: "place",
    width: 3,
    times,
    coefficients: Float64Array.from(placeCoeffs),
  };
  const attitude: IAutoMovieStagedCurve = {
    kind: "attitude",
    width: 4,
    times,
    coefficients: Float64Array.from(attCoeffs),
  };
  return {
    body,
    interval: { start: knots[0]!, end: knots[knots.length - 1]! },
    holder,
    coordinates: [],
    still: new Float64Array(),
    place,
    attitude,
  };
}

const SITE = (body: number, site: number): IAutoMovieResolvedFrame => ({
  type: "fixed",
  body,
  link: 0,
  site,
  transform: ORIGIN,
});

test.each([0.9996, 0.75])("preserve the load of active grip members before release from %s s", (last) => {
  const related = relateBodies({
    bodies: ["jaw", "brace", "stand", "crate"].map((id, i) => ({
      rig: slab(id, { type: "point" }), fixed: i !== 3,
    })),
    relations: [
      { id: "grip", a: SITE(0, 0), b: SITE(3, 0), to: 1 },
      { id: "brace", a: SITE(1, 0), b: SITE(3, 0), from: 0.5, to: 1 },
      { id: "land", a: SITE(2, 0), b: SITE(3, 0), from: 1, to: 2 },
    ],
    instants: { last, release: 1 }, end: 2,
  });
  const [grip, brace, land, preload, release] = related.staging.statements;
  assert.ok(grip?.statement.type === "relation" && brace?.statement.type === "relation" &&
    land?.statement.type === "relation" && preload && release);
  const staging: IAutoMovieResolvedStaging = {
    ...related.staging,
    statements: [
      {
        ...grip, moments: Int32Array.of(grip.from, grip.to, preload.from, release.from),
        statement: { ...grip.statement, load: { type: "force", normal: { keys: [
          { at: atMoment("last"), value: 10 }, { at: atMoment("release"), value: 0 },
        ] } } },
      },
      { ...brace, statement: { ...brace.statement, load: { type: "force", normal: 2 } } },
      { ...land, statement: { ...land.statement, load: { type: "force", normal: 12 } } },
      preload, release,
    ],
  };
  const cut = AutoMovieKinematicsPhaseCut.cut({ staging, seconds: related.schedule.seconds, missed: [] });
  assert.ok(cut.success, JSON.stringify(cut));
  const pieces = staging.bodies.map((_, body) =>
    makeSegmentedCurves(body, [0, 2], () => [0, 0, 0], () => [0, 0, 0]));
  const readers = cut.value.phases.map((_, phase) =>
    preparePhaseContacts({ staging, schedule: cut.value, pieces, bodies: Int32Array.of(3), phase }));
  const sample = (phase: number, second: number, side: "left" | "right") => {
    const instant = readers[phase]!.readInstant(second, side);
    assert.ok(instant.success, JSON.stringify(instant));
    return instant.value.map(({ relation, force }) => [relation, force]);
  };
  assert.equal(cut.value.phases[1]!.interval.end, 1);
  assert.deepEqual(sample(2, 1, "right"), [[2, 12]]);
  assert.deepEqual(sample(1, last, "right"), [[0, 10], [1, 2]]);
  assert.deepEqual(sample(1, 1, "left"), [[0, 0], [1, 2]]);
  assert.deepEqual(sample(0, 0.25, "right"), [[0, 10]]);
  assert.deepEqual(sample(2, 1, "right"), [[2, 12]]);
});

test.each([
  [-1, "frames", false], [1, "frames", false], [-1, "surfaces", false], [1, "surfaces", false],
  [-1, "frames", true], [1, "frames", true], [-1, "surfaces", true], [1, "surfaces", true],
] as const)(
  "a pinned patch that pitches toward %i bears on its lower edge without sliding (%s, bounded=%s)", (sign, meet, bounded) => {
  const speed = meet === "frames" ? 0.125 : 0;
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("base", square(1)), fixed: speed === 0 }, { rig: slab("top", square(0.1)) }],
    relations: [{ id: "pitch", a: SITE(0, 0), b: SITE(1, 0), meet }],
    end: 1,
  });
  const pieces = [
    makeSegmentedCurves(0, [0, 1], (t) => [speed * t, 0, 0], () => [speed, 0, 0]),
    makeSegmentedCurves(1, [0, 1], (t) => [(speed + 0.02) * t, 0, 0], () => [speed + 0.02, 0, 0],
      (t) => [Math.cos(t * 0.08), 0, 0, -sign * Math.sin(t * 0.08)],
      (t) => [-0.08 * Math.sin(t * 0.08), 0, 0, -sign * 0.08 * Math.cos(t * 0.08)]),
  ];
  const reader = preparePhaseContacts({
    staging: {
      ...staging,
      statements: staging.statements.map((stmt) => stmt.statement.type === "relation"
        ? { ...stmt, ...(meet === "surfaces" && { rests: [0, 0] as const }),
          statement: {
            ...stmt.statement,
            ...(bounded && { tolerance: { distance: 0.002 } }),
            hold: { turnX: bounded ? { type: "bounded" as const, least: -15, most: 15 } : { type: "open" as const } },
          } }
        : stmt),
    },
    schedule, pieces, bodies: Int32Array.of(1), phase: 0,
  });
  for (const begin of [0, 1]) {
    const full = reader.readAt(begin);
    assert.ok(full.success);
    const contact = full.value[0]!;
    assert.equal(contact.slides, undefined);
    for (const second of bounded ? [1, 0.5, 0.1, 0.01, 0] : [1, 0.5, 0]) {
      const side = second === 1 ? "left" : "right";
      const actual = placeContactAt(contact, second, side)!;
      const instant = reader.readInstant(second, side);
      assert.ok(instant.success, JSON.stringify(instant));
      const expected = instant.value[0]!;
      assert.equal(expected.corners.length, second <= 0.01 ? 4 : 2);
      assert.equal(actual.corners.length, expected.corners.length);
      for (const { x, y, z } of actual.corners)
        assert.ok(expected.corners.some((p) => Math.hypot(p.x - x, p.y - y, p.z - z) < 1e-5));
    }
  }
});

test("a pinned patch that pitches and rolls loses its resistance to twist at one corner", () => {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("base", square(1)), fixed: true }, { rig: slab("top", square(0.1)) }],
    relations: [{ id: "pin", a: SITE(0, 0), b: SITE(1, 0), meet: "frames" }],
    end: 1,
  });
  const turn = { type: "bounded", least: -8, most: 8 } as const;
  const reader = preparePhaseContacts({
    staging: {
      ...staging,
      statements: staging.statements.map((one) => one.statement.type === "relation"
        ? { ...one, statement: { ...one.statement, hold: { turnX: turn, turnZ: turn } } }
        : one),
    },
    schedule, bodies: Int32Array.of(1), phase: 0,
    pieces: [
      makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
      // Rotation around the diagonal x = z leaves the opposite diagonal with one lowest corner.
      makeSegmentedCurves(1, [0, 1], () => [0, 0, 0], () => [0, 0, 0],
        (t) => [0.04 * t, 0, 0.04 * t, Math.sqrt(1 - 2 * (0.04 * t) ** 2)]),
    ],
  });
  const prepared = reader.readAt(0);
  assert.ok(prepared.success);
  const load = { force: { x: 0, y: 100, z: 0 }, moment: { x: 0, y: 0.003, z: 0 } };
  for (const second of [0, 0.5, 1]) {
    const side = second === 1 ? "left" : "right";
    const instant = reader.readInstant(second, side);
    assert.ok(instant.success);
    for (const face of [instant.value[0], placeContactAt(prepared.value[0]!, second, side)]) {
      assert.ok(face);
      assert.equal(face.corners.length, second === 0 ? 4 : 1);
      const limits = limitsOfLoad(load, ORIGIN.position, [face], { body: "top", part: "slab" });
      assert.deepEqual(limits.map(({ field, limit, asked }) => [field, limit.value, asked?.value]),
        second === 0 ? [] : [["moment", 0, 0.003]]);
    }
  }
});

test.each([[-1, false], [1, false], [-1, true], [1, true]] as const)(
  "a turn around an offset pin keeps the footprint across a placement cut (sign %i, reversed %s)",
  (sign, reversed) => {
    const pin: IAutoMovieResolvedFrame = {
      type: "fixed", body: 1, link: 0, site: 0,
      transform: { ...ORIGIN, position: { x: 0.04, y: 0, z: 0 } },
    };
    const base = SITE(0, 0);
    const { staging, schedule } = relateBodies({
      bodies: [{ rig: slab("deck", square(1)) }, { rig: slab("sole", square(0.1)) }],
      relations: [{ id: "pivot", a: reversed ? pin : base, b: reversed ? base : pin, meet: "frames" }],
      end: 1,
    });
    const cut = 0.85;
    const deck = (t: number) => [0, 0, 0.04 * t] as const;
    const leg = (begin: number, end: number) => makeSegmentedCurves(
      1, [begin, end], (t) => [0.02 * t, 0, 0.04 * t], () => [0.02, 0, 0.04],
      (t) => t === cut ? [0, sign * Math.SQRT1_2, 0, Math.SQRT1_2] : [0, 0, 0, 1],
    );
    const props = {
      staging: {
        ...staging,
        statements: staging.statements.map((one) => one.statement.type === "relation"
          ? { ...one, statement: { ...one.statement, hold: {
              x: { type: "held" as const, value: 0.025 }, turnY: { type: "open" as const },
            } } }
          : one),
      },
      schedule, phase: 0, bodies: Int32Array.of(1), slips: false,
      pieces: [makeSegmentedCurves(0, [0, 1], deck, () => [0, 0, 0.04]), leg(0, cut), leg(cut, 1)],
    };
    const read = AutoMovieKinematicsContactReading.prepare(props);
    const instant = preparePhaseContacts(props);
    for (const anchor of [0, 1, cut]) {
      const full = read(anchor);
      assert.ok(full.success, JSON.stringify(full));
      assert.equal(full.value.length, 1);
      for (const [second, side] of [
        [cut, "left"], [cut + 1 / 120, "right"], [1, "left"],
        [cut, "right"], [cut - 1 / 120, "left"], [0, "right"],
      ] as const) {
        const face = placeContactAt(full.value[0]!, second, side);
        const direct = instant.readInstant(second, side);
        assert.ok(face && direct.success);
        assert.equal(face.relation, direct.value[0]!.relation);
        assert.equal(face.corners.length, 4);
        for (const { x, y, z } of face.corners)
          assert.ok(direct.value[0]!.corners.some((p) =>
            Math.hypot(x - p.x, y - p.y, z - p.z) <= staging.staging.tolerance.distance));
        if (second !== cut) continue;
        // At a quarter turn the sole centre lies behind the offset
        // point in its local x direction. The reverse hold adds its arm.
        const x = face.corners.reduce((sum, p) => sum + p.x, 0) / 4;
        const z = face.corners.reduce((sum, p) => sum + p.z, 0) / 4;
        assert.ok(Math.abs(x - (reversed ? 0 : 0.025)) < 1e-9);
        assert.ok(Math.abs(z - 0.04 * cut - sign * (reversed ? 0.065 : 0.04)) < 1e-9);
      }
    }
  },
);

test.each([[-1, false], [1, false], [-1, true], [1, true]] as const)(
  "an offset pivot loses and recovers support on a small deck (sign %i, reversed %s)",
  (sign, reversed) => {
    const pin = (body: number, x: number, z: number): IAutoMovieResolvedFrame => ({
      type: "fixed", body, link: 0, site: 0, transform: { ...ORIGIN, position: { x, y: 0, z } },
    });
    const deck = pin(0, 0, sign * 0.095);
    const sole = pin(1, 0.04, 0);
    const { staging, schedule } = relateBodies({
      bodies: [{ rig: slab("deck", square(0.02)) }, { rig: slab("sole", square(0.1)) }],
      relations: [{ id: "pivot", a: reversed ? sole : deck, b: reversed ? deck : sole, meet: "frames" }],
      end: 1,
    });
    const cut = 0.85;
    const travel = (t: number) => [0, 0, 0.04 * t] as const;
    const speed = () => [0, 0, 0.04] as const;
    const turn = (begin: number, end: number) => makeSegmentedCurves(
      1, [begin, end], travel, speed,
      (t) => t === cut ? [0, sign * Math.SQRT1_2, 0, Math.SQRT1_2] : [0, 0, 0, 1],
    );
    const props = {
      staging: {
        ...staging,
        statements: staging.statements.map((one) => one.statement.type === "relation"
          ? { ...one, statement: { ...one.statement, hold: {
              x: { type: "held" as const, value: 0.025 }, turnY: { type: "open" as const },
            } } }
          : one),
      },
      schedule, phase: 0, bodies: Int32Array.of(1), slips: false,
      pieces: [makeSegmentedCurves(0, [0, 1], travel, speed), turn(0, cut), turn(cut, 1)],
    };
    const reader = preparePhaseContacts(props);
    const read = AutoMovieKinematicsContactReading.prepare(props);
    const timed = { staging: props.staging, schedule, passes: bindPasses() };
    let fullReads = 0;
    const forward: typeof AutoMovieKinematicsContactReading.read = (request) => {
      ++fullReads;
      return timed.passes.readContacts(request);
    };
    const weighted = bindWeights({
      sweepTree: timed.passes.sweepTree,
      readContacts: Object.assign(forward, { prepareContactStage: timed.passes.prepareSurfaces }),
    });
    const direct = { ...timed, passes: { ...timed.passes, ...weighted } };
    const interval = schedule.phases[0]!.interval;
    const record: IMovement.IMass = {
      phase: 0, bodies: props.bodies, interval, mass: 2, centre: props.pieces[0]!.place!,
      bearing: Int32Array.of(0),
      load: {
        force: standCurve("place", [0, 19.62, 0], interval),
        moment: standCurve("place", [0, 0, 0], interval),
      },
    };
    const initial = read(0);
    assert.ok(initial.success);
    const phase = { phase: 0, bodies: [1], interval, contacts: initial.value, burdens: [] };
    for (const second of [0, cut, 1, cut, 0]) {
      const loaded = supportsAt(timed, { pieces: props.pieces, masses: [record] }, second);
      const rest = supportAtRest(timed, props.pieces, phase, second);
      assert.ok(rest.success);
      assert.equal(loaded.length, second === cut ? 0 : 1);
      assert.equal(rest.value === null, second === cut);
      assert.deepStrictEqual(supportsAt(direct, { pieces: props.pieces, masses: [record] }, second), loaded);
      assert.deepStrictEqual(supportAtRest(direct, props.pieces, phase, second), rest);
    }
    assert.equal(fullReads, 0);
    const metered = { ...direct, passes: { ...direct.passes, debit: (): void => undefined } };
    assert.deepStrictEqual(
      supportAtRest(metered, props.pieces, phase, cut),
      supportAtRest(timed, props.pieces, phase, cut),
    );
    assert.equal(fullReads, 1);
    const refusal = new Error("injected contact reader");
    const injected = { ...direct, passes: { ...direct.passes, readContacts: (): never => { throw refusal; } } };
    assert.throws(() => supportsAt(injected, { pieces: props.pieces, masses: [record] }, cut), refusal);
    for (const anchor of [0, 1]) {
      const full = read(anchor);
      assert.ok(full.success);
      const reserve = prepareReserveReader({
        ...props, contacts: full.value, applied: [], moved: true, tolerance: 1e-5,
      });
      assert.ok(reserve.success);
      // The initial 95 mm offset leaves 5 mm of support past the centre.
      // The quarter turn adds 40 or 65 mm, exceeding the combined 120 mm.
      for (const [second, side] of [[0, "right"], [cut, "left"], [1, "left"], [cut, "right"], [0, "right"]] as const) {
        const face = placeContactAt(full.value[0]!, second, side);
        const instant = reader.readInstant(second, side);
        const result: IAutoMovieStagingResult<number> = reserve.value.read(second, side);
        assert.ok(result.success);
        if (second === cut) {
          assert.equal(face, null);
          assert.ok(!instant.success);
          assert.deepEqual(instant.value, []);
          assert.ok(instant.errors.some(({ kind }) => kind === "conflict"));
          assert.equal(result.value, -Infinity);
          assert.deepEqual(reserve.value.limits(second, side, { body: "sole", part: "slab" }), []);
        } else {
          assert.ok(face && instant.success);
          assert.equal(instant.value.length, 1);
          assert.ok(Math.abs(result.value - 0.005) < 1e-5, String(result.value));
        }
      }
    }
  },
);

test.each([false, true])("a planted patch keeps its first place on a moving deck across a cut (bounded yaw %s)", (bounded) => {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("deck", square(1)) }, { rig: slab("pad", square(0.1)) }],
    relations: [{ id: "plant", a: SITE(0, 0), b: SITE(1, 0), meet: "surfaces" }],
    end: 1,
  });
  const yaw = 0.12;
  const reader = preparePhaseContacts({
    staging: {
      ...staging,
      statements: staging.statements.map((one) => one.statement.type === "relation"
        ? { ...one, statement: { ...one.statement, hold: {
            turnY: bounded ? { type: "bounded" as const, least: -10, most: 10 } : { type: "held" as const, value: 0 },
            turnX: { type: "open" as const },
          } } }
        : one),
    },
    schedule, phase: 0, bodies: Int32Array.of(1),
    pieces: [
      makeSegmentedCurves(0, [0, 1], (t) => [0.2 * t, 0, 0], () => [0.2, 0, 0]),
      makeSegmentedCurves(1, [0, 0.5], (t) => [0.03 + 0.3 * t, 0, 0.04], () => [0.3, 0, 0],
        (t) => [Math.cos(yaw * t), 0, -Math.sin(yaw * t), 0]),
      makeSegmentedCurves(1, [0.5, 1], (t) => [0.08 + 0.2 * t, 0, 0.05], () => [0.2, 0, 0],
        () => [Math.cos(0.08), 0, 0, -Math.sin(0.08)]),
    ],
  });
  for (const anchor of [1, 0]) {
    const full = reader.readAt(anchor);
    assert.ok(full.success, JSON.stringify(full));
    for (const side of ["left", "right"] as const) {
      const direct = reader.readInstant(0.5, side);
      assert.ok(direct.success);
      for (const face of [placeContactAt(full.value[0]!, 0.5, side), direct.value[0]]) {
        assert.ok(face);
        assert.equal(face.corners.length, side === "left" ? 4 : 2);
        const xs = face.corners.map(({ x }) => x);
        const reach = bounded && side === "left" ? 0.1 * (Math.cos(yaw) + Math.sin(yaw)) : 0.1;
        assert.ok(Math.abs(Math.min(...xs) - (0.13 - reach)) < 1e-9);
        assert.ok(Math.abs(Math.max(...xs) - (0.13 + reach)) < 1e-9);
        if (side === "left")
          assert.ok(Math.abs(face.corners.reduce((sum, point) => sum + point.z, 0) / 4 - 0.04) < 1e-9);
      }
    }
  }
});

test.each([false, true])("a pitching pin keeps the incoming translation on a moving bearer (reverse %s)", (reverse) => {
  const deck = SITE(0, 0);
  const pin = SITE(1, 0);
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("deck", square(1)) }, { rig: slab("pin", square(0.1)) }],
    relations: [{ id: "plant", from: 0.5, a: reverse ? pin : deck, b: reverse ? deck : pin }],
    instants: { transfer: 0.5 }, end: 1,
  });
  const [plant, transfer] = staging.statements;
  assert.ok(plant?.statement.type === "relation" && transfer);
  const props = {
    staging: {
      ...staging,
      statements: [{
        ...plant, moments: Int32Array.of(plant.from, plant.to, transfer.from),
        statement: { ...plant.statement, hold: {
          x: { type: "kept" as const, at: atMoment("transfer") },
          turnX: { type: "bounded" as const, least: -15, most: 15 },
        } },
      }, transfer],
    },
    schedule, phase: 1, bodies: Int32Array.of(1),
    pieces: [
      makeSegmentedCurves(0, [0, 1], (t) => [0.2 * t, 0, 0], () => [0.2, 0, 0]),
      makeSegmentedCurves(1, [0, 0.5], (t) => [0.03 + 0.2 * t, 0, 0], () => [0.2, 0, 0]),
      // A missed pose on the outgoing side cannot relocate the pressure patch.
      makeSegmentedCurves(1, [0.5, 1], (t) => [0.08 + 0.3 * t, 0, 0], () => [0.3, 0, 0],
        (t) => [Math.sin((t - 0.5) * 0.1), 0, 0, Math.cos((t - 0.5) * 0.1)]),
    ],
  };
  const full = AutoMovieKinematicsContactReading.prepare(props);
  const instant = preparePhaseContacts(props);
  for (const at of [1, 0.5, 0.75]) {
    const read = full(at);
    assert.ok(read.success, JSON.stringify(read));
    const contact = read.value[0]!;
    assert.equal(contact.slides, undefined);
    for (const second of [0.5, 1, 0.75]) {
      const side = second === 1 ? "left" : "right";
      const direct = instant.readInstant(second, side);
      assert.ok(direct.success, JSON.stringify(direct));
      for (const face of [placeContactAt(contact, second, side), direct.value[0]]) {
        assert.ok(face);
        const x = face.corners.reduce((sum, p) => sum + p.x, 0) / face.corners.length;
        assert.ok(Math.abs(x - (0.03 + second * 0.2)) < 1e-9, JSON.stringify({ at, second, x }));
      }
    }
  }
});

test.each([-1, 1])("held roll drift of sign %i cannot remove pressure corners from a pitching pin", (sign) => {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("base", square(1)), fixed: true }, { rig: slab("top", square(0.1)) }],
    relations: [{ id: "pin", a: SITE(0, 0), b: SITE(1, 0), meet: "frames" }],
    end: 1,
  });
  const pieces = [
    makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
    makeSegmentedCurves(1, [0, 1], (t) => [0.02 * t, 0, 0], () => [0.02, 0, 0],
      (t) => [0, 0, sign * Math.sin(t * 0.01), Math.cos(t * 0.01)],
      (t) => [0, 0, sign * 0.01 * Math.cos(t * 0.01), -0.01 * Math.sin(t * 0.01)]),
  ];
  const reader = preparePhaseContacts({
    staging: {
      ...staging,
      statements: staging.statements.map((one) => one.statement.type === "relation"
        ? { ...one, statement: { ...one.statement, hold: { turnX: { type: "open" as const } } } }
        : one),
    },
    schedule, pieces, bodies: Int32Array.of(1), phase: 0,
  });
  for (const anchor of [0, 1]) {
    const result = reader.readAt(anchor);
    assert.ok(result.success);
    for (const second of [1, 0.5, 0]) {
      const actual = placeContactAt(result.value[0]!, second, second === 1 ? "left" : "right");
      assert.ok(actual);
      assert.equal(actual.corners.length, 4);
      for (const { x, z } of actual.corners) {
        assert.ok(Math.abs(Math.abs(x) - 0.1) < 1e-8);
        assert.ok(Math.abs(Math.abs(z) - 0.1) < 1e-8);
      }
    }
  }
});

test.each([true, false])("sliding patches can lose and regain area across the edge of the bearer with slips=%s", (slips) => {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("base", square(0.1)), fixed: true }, { rig: slab("top", square(0.1)) }],
    relations: [{ id: "slide", a: SITE(0, 0), b: SITE(1, 0), meet: "surfaces" }],
    end: 1,
  });
  const pieces = [
    makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
    makeSegmentedCurves(1, [0, 1], (t) => [0.4 * t, 0, 0], () => [0.4, 0, 0], () => [1, 0, 0, 0]),
  ];
  const reader = preparePhaseContacts({
    staging: {
      ...staging,
      statements: staging.statements.map((stmt) => stmt.statement.type === "relation"
        ? { ...stmt, statement: { ...stmt.statement, hold: { x: { type: "open" as const } } } }
        : stmt),
    },
    schedule, pieces, bodies: Int32Array.of(1), phase: 0, slips,
  });
  for (const begin of [0, 0.25, 0.5]) {
    const full = reader.readAt(begin);
    assert.ok(full.success);
    const contact = full.value[0]!;
    if (slips) assert.ok(contact.slides?.length);
    else assert.equal(contact.slides, undefined);
    const sample = (second: number) => placeContactAt(contact, second, "right");
    for (const second of [0.25, 0]) {
      const found = sample(second);
      assert.ok(found);
      const xs = found.corners.map(({ x }) => x);
      assert.equal(xs.length, 4);
      assert.ok(Math.abs(Math.min(...xs) - (0.4 * second - 0.1)) < 1e-12);
      assert.ok(Math.abs(Math.max(...xs) - 0.1) < 1e-12);
    }
    assert.equal(sample(0.75), null);
    assert.equal(sample(0.25)?.corners.length, 4);
    assert.equal(sample(0.75), null);
  }
});

test("a pressure face follows both placements of its bearer across a reversal", () => {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("base", square(1)) }, { rig: slab("top", square(0.1)) }],
    relations: [{ id: "pin", a: SITE(0, 0), b: SITE(1, 0), meet: "frames" }],
    end: 1,
  });
  const pieces = [
    makeSegmentedCurves(0, [0, 0.5], (t) => [t, 0, 0], () => [1, 0, 0]),
    makeSegmentedCurves(0, [0.5, 1], (t) => [1 - t, 0, 0], () => [-1, 0, 0]),
    makeSegmentedCurves(1, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
  ];
  const props = { staging, schedule, pieces, bodies: Int32Array.of(1), phase: 0, slips: false };
  const reader = AutoMovieKinematicsContactReading.prepare(props);
  for (const anchor of [1, 0, 0.5, 0.75, 0]) {
    const full = reader(anchor);
    assert.ok(full.success, JSON.stringify(full));
    for (const second of [1, 0.25, 0.5, 0.75, 0]) {
      const contact = placeContactAt(full.value[0]!, second, second === 1 ? "left" : "right");
      assert.ok(contact);
      const left = Math.min(...contact.corners.map(({ x }) => x));
      assert.ok(Math.abs(left - (Math.min(second, 1 - second) - 0.1)) < 1e-10);
      const fresh = AutoMovieKinematicsContactReading.read({ ...props, second });
      assert.ok(fresh.success);
      assert.ok(Math.abs(left - Math.min(...fresh.value[0]!.at.corners.map(({ x }) => x))) < 1e-10);
    }
  }
});

for (const field of ["force", "share"] as const)
  test(`prepared contacts read the ${field} clock independently of the cord clock`, (): void => {
    const { staging, schedule } = relateBodies({
      bodies: ["stand", "block"].map((name) => ({ rig: slab(name, { type: "point" }) })),
      relations: [{ id: "grip", a: SITE(0, 0), b: SITE(1, 0), to: 4 }],
      instants: { first: 0, middle: 2, end: 4 },
      end: 4,
    });
    const [relation, first, middle, end] = staging.statements;
    assert.ok(relation?.statement.type === "relation" && first && middle && end);
    const declared = relation.statement;
    const scalar = { keys: [{ at: atMoment("first"), value: 0 }, { at: atMoment("middle"), value: 1 }] };
    const pieces = [0, 1].map((body) =>
      makeSegmentedCurves(body, [0, 4], () => [0, 0, 0], () => [0, 0, 0]),
    );
    const read = (moving: boolean) => {
      const active: IAutoMovieResolvedStaging = {
        ...staging,
        statements: [
          {
            ...relation,
            moments: Int32Array.of(
              relation.from, relation.to, first.from, middle.from,
              ...(moving ? [middle.from, end.from] : []),
            ),
            statement: {
              ...declared,
              load: field === "share" ? { type: "share", share: scalar } : { type: "force", normal: scalar },
              cord: { at: moving ? { keys: [{ at: atMoment("middle"), value: 1 }, { at: atMoment("end"), value: 0.5 }] } : 1 },
            },
          },
          first, middle, end,
        ],
      };
      // A point contact isolates the load from any change to the surface.
      const reader = preparePhaseContacts({ staging: active, schedule, pieces, bodies: Int32Array.of(1), phase: 0 });
      return [4, 1, 0, 2, 1].map((second) => {
        const instant = reader.readInstant(second);
        const full = reader.readAt(second);
        assert.ok(instant.success && full.success);
        assert.deepEqual(instant.warnings, full.warnings);
        assert.deepEqual(instant.value, full.value.map(({ at }) => at));
        return { instant, full };
      });
    };
    const fixed = read(false);
    const moving = read(true);
    const expected: readonly number[] = [1, 0.5, 0, 1, 0.5];
    for (const [index, { instant }] of fixed.entries()) {
      const value = instant.value[0]![field];
      assert.ok(value !== null && Math.abs(value - expected[index]!) <= Number.EPSILON);
    }
    assert.deepEqual(moving, fixed);
  });

describe("Rank #1 preparePhaseContacts complexity guards and full-read parity", (): void => {
  test("32 and 64 outer x inner samples with two frictional patch contacts do 1 sweep per distinct (body, pose, side) and skip moves-only fitting in instant mode", (): void => {
    for (const count of [32, 64]) for (const open of [false, true]) {
      const duration: number = 2;
      const knots: number[] = Array.from(
        { length: count + 1 },
        (_, i) => (duration * i) / count,
      );
      const floor = slab("floor", square(5), { id: "floor", friction: 0.5 });
      const box = slab(
        "box",
        square(0.2),
        { id: "box", friction: 0.5 },
        [
          {
            id: "face2",
            on: {
              type: "link",
              id: "slab",
              frame: {
                position: { x: 0.5, y: 0, z: 0 },
                rotation: ORIGIN.rotation,
              },
            },
            surface: square(0.2),
            material: "box",
          },
        ],
      );
      const { staging, schedule } = relateBodies({
        bodies: [{ rig: floor }, { rig: box }],
        relations: [
          { id: "c1", a: SITE(0, 0), b: SITE(1, 0) },
          { id: "c2", a: SITE(0, 0), b: SITE(1, 1) },
        ],
        end: duration,
      });
      const updatedStatements = staging.statements.map((stmt) =>
        stmt.statement.type === "relation"
          ? {
              ...stmt,
              statement: {
                ...stmt.statement,
                hold: { ...(open && { x: { type: "open" as const } }), turnX: { type: "held" as const, value: 180 } },
              },
            }
          : stmt,
      );
      let materialNames: number = 0;
      const swept = [0, 0];
      const bodies = staging.bodies.map((one, index) => {
        const { rig } = one;
        const face = rig.rig.materials![0]!;
        const materials = Array.from({ length: count }, (_, i) => ({
          ...face,
          get id(): string {
            ++materialNames;
            return i === count - 1 ? face.id : "other" + i;
          },
        }));
        return {
          ...one,
          rig: {
            ...rig,
            rig: {
              ...rig.rig,
              materials,
              get joints() {
                ++swept[index]!;
                return rig.rig.joints;
              },
            },
          },
        };
      });
      const resolvedStaging = { ...staging, bodies, statements: updatedStatements };

      // Stationary floor + slowly translating box over `count` segments.
      const pieces: readonly IAutoMovieResolvedPieces[] = [
        makeSegmentedCurves(
          0,
          knots,
          (t) => [0.05 * t, 0, 0],
          () => [0.05, 0, 0],
          (t) => {
            const half: number = 0.05 * t;
            return [0, AutoMovieGeometryMath.sin(half), 0, AutoMovieGeometryMath.cos(half)];
          },
          (t) => {
            const half: number = 0.05 * t;
            return [
              0,
              0.05 * AutoMovieGeometryMath.cos(half),
              0,
              -0.05 * AutoMovieGeometryMath.sin(half),
            ];
          },
        ),
        makeSegmentedCurves(
          1,
          knots,
          (t) => [0.05 * t, 0, 0],
          () => [0.05, 0, 0],
          (t) => {
            // 180 deg about X composed with slight Y rotation.
            const half: number = 0.05 * t;
            return [
              AutoMovieGeometryMath.cos(half),
              0,
              AutoMovieGeometryMath.sin(half),
              0,
            ];
          },
          (t) => {
            const half: number = 0.05 * t;
            return [
              -0.05 * AutoMovieGeometryMath.sin(half),
              0,
              0.05 * AutoMovieGeometryMath.cos(half),
              0,
            ];
          },
        ),
      ];

      const poses = [0, 0];
      // Each moving body takes one copy of its starting values for a fresh pose.
      const counted = pieces.map((piece, index) => ({
        ...piece,
        get still(): Float64Array {
          ++poses[index]!;
          return piece.still;
        },
      }));
      const reader = preparePhaseContacts({
        staging: resolvedStaging,
        schedule,
        pieces: counted,
        bodies: Int32Array.of(1),
        phase: 0,
      });
      // Both contacts use the last material of each rig.
      assert.equal(materialNames, 2 * count);
      // Query all `count + 1` outer knot times in instant mode.
      for (let i: number = 0; i <= count; ++i) {
        const res = reader.readInstant(knots[i]!);
        assert.equal(res.success, true);
        assert.equal(res.value.length, 2);
        for (const [relation, contact] of res.value.entries()) {
          assert.equal(contact.relation, relation);
          assert.equal(contact.friction, 0.5);
          assert.equal(contact.corners.length, 4);
          if (!open) assert.equal(contact.slides, undefined);
        }
      }

      // On the common knot grid with 2 bodies, each inner stretch probes 3 coarse (0, 0.5, 1)
      // plus at most 9 fine points if moving; total distinct (body, t, side) across the ENTIRE
      // phase is <= 2 bodies * (count * 12 + 2). Crucially, it is O(count), NOT O(count^2)!
      const maxExpectedSweeps: number = 2 * (count * 12 + 4);
      // Only the frame sweep reads the joint list of these single-link rigs.
      assert.deepEqual(swept, poses, "one frame sweep per fresh pose");
      if (!open) {
        assert.deepEqual(poses, [count + 1, 0]);
        continue;
      }
      assert.ok(poses.every((n) => n >= count + 1));
      const poseReads = poses[0]! + poses[1]!;
      assert.ok(
        2 * (count + 1) <= poseReads && poseReads <= maxExpectedSweeps,
        `count=${count}: expected <= ${maxExpectedSweeps} pose reads across ${count + 1} outer samples x 2 contacts, got ${poseReads}`,
      );
    }
  });

  test("preserves exact results and ordered findings vs full contact reads across sliding start/end, rotating footprint, moving holder, and missing frame", (): void => {
    const duration: number = 2;
    const knots: number[] = [0, 0.5, 1.0, 1.5, 2.0];
    const floor = slab("floor", square(5), { id: "floor", friction: 0.5 });
    const carrier = slab("carrier", square(3), { id: "carrier", friction: 0.5 });
    const slider = slab("slider", square(0.25), { id: "slider", friction: 0.5 });

    // 1. Sliding start/end + rotating footprint on a moving bearer (carrier held by floor).
    const { staging, schedule } = relateBodies({
      bodies: [{ rig: floor }, { rig: carrier }, { rig: slider }],
      relations: [
        { id: "hold-carrier", a: SITE(0, 0), b: SITE(1, 0) },
        { id: "slide-on-carrier", a: SITE(1, 0), b: SITE(2, 0) },
      ],
      end: duration,
    });
    const relStaging = {
      ...staging,
      statements: staging.statements.map((stmt) =>
        stmt.statement.type === "relation"
          ? {
              ...stmt,
              statement: {
                ...stmt.statement,
                hold:
                  stmt.statement.id === "slide-on-carrier"
                    ? {
                        x: { type: "open" as const },
                        z: { type: "open" as const },
                        turnX: { type: "held" as const, value: 180 },
                      }
                    : { turnX: { type: "held" as const, value: 180 } },
              },
            }
          : stmt,
      ),
    };
    // Slider rests during [0, 0.5], slides and rotates during [0.5, 1.5], rests during [1.5, 2.0].
    const slidePos = (t: number): number => {
      if (t <= 0.5) return 0;
      if (t >= 1.5) return 0.4;
      const u: number = t - 0.5;
      return 0.4 * (3 * u * u - 2 * u * u * u);
    };
    const slideVel = (t: number): number => {
      if (t <= 0.5 || t >= 1.5) return 0;
      const u: number = t - 0.5;
      return 0.4 * (6 * u - 6 * u * u);
    };
    const pieces: readonly IAutoMovieResolvedPieces[] = [
      makeSegmentedCurves(
        0,
        knots,
        (t) => [0.1 * t, 0, 0],
        () => [0.1, 0, 0],
      ),
      makeSegmentedCurves(
        1,
        knots,
        () => [0, 0, 0],
        () => [0, 0, 0],
        undefined,
        undefined,
        0,
      ),
      makeSegmentedCurves(
        2,
        knots,
        (t) => [0.1 * t + slidePos(t), 0, 0],
        (t) => [0.1 + slideVel(t), 0, 0],
        (t) => {
          // Rotating footprint about vertical axis while flipped face-down.
          const half: number = 0.25 * slidePos(t);
          return [
            AutoMovieGeometryMath.cos(half),
            0,
            AutoMovieGeometryMath.sin(half),
            0,
          ];
        },
        (t) => {
          const half: number = 0.25 * slidePos(t);
          const dHalf: number = 0.25 * slideVel(t);
          return [
            -dHalf * AutoMovieGeometryMath.sin(half),
            0,
            dHalf * AutoMovieGeometryMath.cos(half),
            0,
          ];
        },
      ),
    ];

    const phaseReader = preparePhaseContacts({
      staging: relStaging,
      schedule,
      pieces,
      bodies: Int32Array.of(2),
      phase: 0,
    });
    const probeTimes: readonly number[] = [0, 0.25, 0.75, 1.0, 1.25, 1.75, 2.0];
    let sawSliding: boolean = false;
    let sawResting: boolean = false;
    for (const t of probeTimes) {
      const instant = phaseReader.readInstant(t);
      const full = AutoMovieKinematicsContactReading.read({
        staging: relStaging,
        schedule,
        pieces,
        bodies: Int32Array.of(2),
        phase: 0,
        second: t,
      });
      assert.equal(instant.success, full.success, `t=${t}`);
      assert.deepEqual(
        instant.success ? instant.warnings : instant.errors,
        full.success ? full.warnings : full.errors,
        `ordered findings at t=${t}`,
      );
      const fullInstant = full.value.map((one) =>
        readContactAt(one, { begin: t, end: t }, 0),
      );
      assert.deepEqual(instant.value, fullInstant, `contacts at t=${t}`);
      if (instant.value[0]?.slides !== undefined) sawSliding = true;
      else sawResting = true;
    }
    assert.ok(sawSliding && sawResting, "must observe both resting and dynamic sliding intervals");

    // 2. Missing bearer movement: instant mode must preserve exact missing findings!
    const missingPieces: readonly IAutoMovieResolvedPieces[] = [pieces[2]!];
    const missingReader = preparePhaseContacts({
      staging: relStaging,
      schedule,
      pieces: missingPieces,
      bodies: Int32Array.of(2),
      phase: 0,
    });
    const instMiss = missingReader.readInstant(0.5);
    const fullMiss = AutoMovieKinematicsContactReading.read({
      staging: relStaging,
      schedule,
      pieces: missingPieces,
      bodies: Int32Array.of(2),
      phase: 0,
      second: 0.5,
    });
    assert.equal(instMiss.success, fullMiss.success);
    assert.deepEqual(
      instMiss.success ? instMiss.warnings : instMiss.errors,
      fullMiss.success ? fullMiss.warnings : fullMiss.errors,
    );
  });

  test("omits relations whose hold leaves the contact normal open while keeping tangential slides and borne-side point offsets", (): void => {
    const pointRig = (id: string): IAutoMovieRig =>
      slab(id, { type: "point" }, { id, friction: 0.8 });
    const groundRig: IAutoMovieRig = slab(
      "ground",
      square(5),
      { id: "ground", friction: 0.8 },
    );

    // 1. Scale- and orientation-invariant open-normal guide omission alongside a valid bearing.
    for (const scale of [0.1, 1, 10]) {
      const { staging, schedule } = relateBodies({
        bodies: [
          { rig: groundRig },
          { rig: pointRig("guide") },
          { rig: pointRig("body") },
        ],
        relations: [
          { id: "floor", a: SITE(0, 0), b: SITE(2, 0) },
          { id: "guide", a: SITE(1, 0), b: SITE(2, 0) },
        ],
        end: 1,
      });
      const updated = {
        ...staging,
        statements: staging.statements.map((stmt) => {
          if (stmt.statement.type !== "relation") return stmt;
          if (stmt.statement.id === "floor")
            return {
              ...stmt,
              statement: {
                ...stmt.statement,
                hold: {
                  turnX: { type: "open" as const },
                  turnY: { type: "open" as const },
                  turnZ: { type: "open" as const },
                },
              },
            };
          return {
            ...stmt,
            statement: {
              ...stmt.statement,
              hold: {
                x: { type: "held" as const, value: -0.035 * scale },
                y: { type: "open" as const },
                turnX: { type: "open" as const },
                turnY: { type: "open" as const },
                turnZ: { type: "open" as const },
              },
            },
          };
        }),
      };
      // Tilt both guide and floor frames by 30 deg about Z so the test checks rotated open axes too.
      const halfAngle: number = Math.PI / 12;
      const rotZ = [0, 0, AutoMovieGeometryMath.sin(halfAngle), AutoMovieGeometryMath.cos(halfAngle)] as const;
      const knots: readonly number[] = [0, 0.5, 1];
      const pieces: readonly IAutoMovieResolvedPieces[] = [
        makeSegmentedCurves(0, knots, () => [0, 0, 0], () => [0, 0, 0], () => rotZ),
        makeSegmentedCurves(
          1,
          knots,
          () => [0.135 * scale, 0.58 * scale, 0],
          () => [0, 0, 0],
          () => rotZ,
        ),
        makeSegmentedCurves(
          2,
          knots,
          (t) => [0, -0.08 * scale * t, 0],
          () => [0, -0.08 * scale, 0],
          (t) => [
            AutoMovieGeometryMath.sin(0.1 * t),
            0,
            0,
            AutoMovieGeometryMath.cos(0.1 * t),
          ],
          (t) => [
            0.1 * AutoMovieGeometryMath.cos(0.1 * t),
            0,
            0,
            -0.1 * AutoMovieGeometryMath.sin(0.1 * t),
          ],
        ),
      ];

      const res = AutoMovieKinematicsContactReading.read({
        staging: updated,
        schedule,
        pieces,
        bodies: Int32Array.of(2),
        phase: 0,
      });
      assert.equal(res.success, true, `scale=${scale}`);
      assert.equal(
        res.value.length,
        2,
        `scale=${scale}: 1-open-axis guide must emit a bilateral lateral guide contact`,
      );
      const guide = res.value.find((c) => c.at.relation === 1);
      assert.ok(guide !== undefined, `scale=${scale}: guide contact present`);
      assert.equal(guide.at.pull, Infinity, `scale=${scale}: bilateral pull`);
      assert.equal(guide.at.force, 0, `scale=${scale}: zero force along open axis`);
      assert.equal(guide.slides, undefined, `scale=${scale}: free along open axis, no slides`);
    }

    // 1b. Vertical 1-open-axis guide rail (`y: open`) via MassSupport:
    // (a) cannot bear gravity alone (F_y === 0 -> reserve === -Infinity),
    // (b) together with a ground foot on z=0, balances pitching dL_x/dt at c_z=0 with F_y(guide)=0.
    {
      const gravity = { x: 0, y: -9.81, z: 0 };
      const { staging: vStaging, schedule: vSchedule } = relateBodies({
        bodies: [
          { rig: slab("ground", square(1), { id: "ground", friction: 1 }) },
          { rig: pointRig("rail") },
          { rig: pointRig("body") },
        ],
        relations: [
          { id: "foot", a: SITE(0, 0), b: SITE(2, 0) },
          { id: "guide", a: SITE(1, 0), b: SITE(2, 0) },
        ],
        end: 1,
      });
      const vWithHold = {
        ...vStaging,
        statements: vStaging.statements.map((stmt, idx) =>
          stmt.statement.type === "relation" && idx === 1
            ? {
                ...stmt,
                statement: {
                  ...stmt.statement,
                  hold: {
                    x: { type: "held" as const, value: -0.035 },
                    y: { type: "open" as const },
                    z: { type: "held" as const, value: 0 },
                  },
                },
              }
            : stmt,
        ),
      };
      const vPieces: readonly IAutoMovieResolvedPieces[] = [
        makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
        makeSegmentedCurves(1, [0, 1], () => [0.135, 0.58, 0], () => [0, 0, 0]),
        makeSegmentedCurves(2, [0, 1], () => [0.1, 0.58, 0], () => [0, 0, 0]),
      ];
      const vRes = AutoMovieKinematicsContactReading.read({
        staging: vWithHold,
        schedule: vSchedule,
        pieces: vPieces,
        bodies: Int32Array.of(2),
        phase: 0,
      });
      assert.equal(vRes.success, true);
      const guide = vRes.value.find((c) => c.at.relation === 1)!;
      assert.equal(guide.at.pull, Infinity);
      assert.equal(guide.at.force, 0);
      assert.ok(Math.abs(guide.at.normal!.y - 1) < 1e-12);
      const guideOnly = AutoMovieKinematicsMassSupport.measure({
        mass: 20,
        gravity,
        centre: { x: 0, y: 0.52, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
        turning: { x: 0, y: 0, z: 0 },
        force: { x: 0, y: 0, z: 0 },
        moment: { x: 0, y: 0, z: 0 },
        contacts: [guide.at],
        tolerance: 1e-4,
        loads: false,
      });
      assert.equal(guideOnly.success, true);
      assert.equal(guideOnly.value.reserve, -Infinity);
      const footAt = {
        relation: 0,
        corners: [{ x: 0.1, y: 0, z: 0 }, { x: -0.1, y: 0, z: 0 }],
        habit: null,
        normal: { x: 0, y: 1, z: 0 },
        friction: 1,
        most: null,
        pull: null,
        share: null,
        force: null,
      };
      const withPitch = AutoMovieKinematicsMassSupport.measure({
        mass: 20,
        gravity,
        centre: { x: 0, y: 0.44, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
        turning: { x: 0.55, y: 0, z: 0 },
        force: { x: 0, y: 0, z: 0 },
        moment: { x: 0, y: 0, z: 0 },
        contacts: [footAt, guide.at],
        tolerance: 1e-4,
        loads: true,
      });
      assert.equal(withPitch.success, true);
      assert.ok(
        withPitch.value.reserve > 0,
        `expected positive reserve at c_z=0, got ${withPitch.value.reserve}`,
      );
      assert.ok(withPitch.value.loads !== null);
      const guideLoad = withPitch.value.loads[1]!;
      assert.ok(
        Math.abs(guideLoad.force.y) < 1e-6,
        `expected F_y(guide)=0, got ${guideLoad.force.y}`,
      );
      assert.ok(
        Math.abs(guideLoad.force.z) > 0.1,
        `expected non-zero lateral F_z(guide), got ${guideLoad.force.z}`,
      );
    }

    // 1c. All 3 translation axes open -> omitted completely (0 contacts).
    const { staging: freeStaging, schedule: freeSchedule } = relateBodies({
      bodies: [{ rig: pointRig("rail") }, { rig: pointRig("body") }],
      relations: [{ id: "freeGuide", a: SITE(0, 0), b: SITE(1, 0) }],
      end: 1,
    });
    const freeWithHold = {
      ...freeStaging,
      statements: freeStaging.statements.map((stmt) =>
        stmt.statement.type === "relation"
          ? {
              ...stmt,
              statement: {
                ...stmt.statement,
                hold: {
                  x: { type: "open" as const },
                  y: { type: "open" as const },
                  z: { type: "open" as const },
                },
              },
            }
          : stmt,
      ),
    };
    const freeRes = AutoMovieKinematicsContactReading.read({
      staging: freeWithHold,
      schedule: freeSchedule,
      pieces: [
        makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
        makeSegmentedCurves(1, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
      ],
      bodies: Int32Array.of(1),
      phase: 0,
    });
    assert.equal(freeRes.success, true);
    assert.equal(freeRes.value.length, 0);

    // 2. Point-to-point contact with held tangential offset (normal Y constrained, X held at -0.035)
    // places its corner at the borne site, not the bearer site.
    const { staging: ptStaging, schedule: ptSchedule } = relateBodies({
      bodies: [{ rig: pointRig("bearer") }, { rig: pointRig("borne") }],
      relations: [{ id: "pin", a: SITE(0, 0), b: SITE(1, 0) }],
      end: 1,
    });
    const ptWithHold = {
      ...ptStaging,
      statements: ptStaging.statements.map((stmt) =>
        stmt.statement.type === "relation"
          ? {
              ...stmt,
              statement: {
                ...stmt.statement,
                hold: {
                  x: { type: "held" as const, value: -0.035 },
                  y: { type: "held" as const, value: 0 },
                  z: { type: "held" as const, value: 0 },
                },
              },
            }
          : stmt,
      ),
    };
    const ptPieces: readonly IAutoMovieResolvedPieces[] = [
      makeSegmentedCurves(0, [0, 1], () => [0.135, 0.58, 0], () => [0, 0, 0]),
      makeSegmentedCurves(1, [0, 1], () => [0.1, 0.58, 0], () => [0, 0, 0]),
    ];
    const ptRes = AutoMovieKinematicsContactReading.read({
      staging: ptWithHold,
      schedule: ptSchedule,
      pieces: ptPieces,
      bodies: Int32Array.of(1),
      phase: 0,
    });
    assert.equal(ptRes.success, true);
    assert.equal(ptRes.value.length, 1);
    assert.ok(
      Math.abs(ptRes.value[0]!.at.corners[0]!.x - 0.1) < 1e-12,
      `expected borne x=0.1, got ${ptRes.value[0]!.at.corners[0]!.x}`,
    );
  });

  test("fitContactWay subdivides rotating bearer identically across sub-frame (0.01 s) and long (10 s) time scales without FRAME_STEP", (): void => {
    const pieceCounts: number[] = [];
    for (const duration of [0.01, 1, 10]) {
      const omega: number = Math.PI / duration; // 180 deg turn over `duration`
      const floor = slab("floor", square(2), { id: "floor", friction: 0.6 });
      const box = slab("box", square(0.2), { id: "box", friction: 0.6 });
      const { staging, schedule } = relateBodies({
        bodies: [{ rig: floor }, { rig: box }],
        relations: [{ id: "rot", a: SITE(0, 0), b: SITE(1, 0) }],
        end: duration,
      });
      const resolvedStaging = {
        ...staging,
        staging: {
          ...staging.staging,
          tolerance: {
            distance: 1e-4,
            angle: 0.5,
            time: 1e-4 * duration,
          },
        },
        statements: staging.statements.map((stmt) =>
          stmt.statement.type === "relation"
            ? {
                ...stmt,
                statement: {
                  ...stmt.statement,
                  hold: { turnX: { type: "held" as const, value: 180 } },
                },
              }
            : stmt,
        ),
      };
      // Build exact-ish 8-segment rotating floor & riding box so fitContactWay must fit curved SO(3) motion.
      const knots: number[] = Array.from({ length: 9 }, (_, i) => (duration * i) / 8);
      const rotY = (t: number): readonly [number, number, number, number] => [
        0,
        AutoMovieGeometryMath.sin(0.5 * omega * t),
        0,
        AutoMovieGeometryMath.cos(0.5 * omega * t),
      ];
      const rotVelY = (t: number): readonly [number, number, number, number] => [
        0,
        0.5 * omega * AutoMovieGeometryMath.cos(0.5 * omega * t),
        0,
        -0.5 * omega * AutoMovieGeometryMath.sin(0.5 * omega * t),
      ];
      const pieces: readonly IAutoMovieResolvedPieces[] = [
        makeSegmentedCurves(0, knots, () => [0, 0, 0], () => [0, 0, 0], rotY, rotVelY),
        makeSegmentedCurves(1, knots, () => [0, 0, 0], () => [0, 0, 0], rotY, rotVelY),
      ];
      const res = AutoMovieKinematicsContactReading.read({
        staging: resolvedStaging,
        schedule,
        pieces,
        bodies: Int32Array.of(1),
        phase: 0,
      });
      assert.equal(res.success, true, `duration=${duration}`);
      assert.equal(res.value.length, 1, `duration=${duration}`);
      const moves = res.value[0]!.moves;
      assert.ok(moves?.attitude !== null && moves?.attitude !== undefined, `duration=${duration}`);
      const count: number = moves.attitude.times.length - 1;
      assert.ok(count >= 8, `duration=${duration}: expected adaptive subdivision, got ${count}`);
      pieceCounts.push(count);
    }
    assert.equal(
      pieceCounts[0],
      pieceCounts[1],
      `sub-frame 0.01 s (${pieceCounts[0]}) must match 1 s (${pieceCounts[1]})`,
    );
    assert.equal(
      pieceCounts[1],
      pieceCounts[2],
      `1 s (${pieceCounts[1]}) must match 10 s (${pieceCounts[2]})`,
    );
  });

  test("a way that stops above the tolerance is told once and still counts, and one that may be halved further tells nothing", (): void => {
    const { staging, schedule } = relateBodies({
      bodies: [
        { rig: slab("floor", square(2), { id: "floor", friction: 0.6 }) },
        { rig: slab("box", square(0.2), { id: "box", friction: 0.6 }) },
      ],
      relations: [{ id: "rot", a: SITE(0, 0), b: SITE(1, 0) }],
      end: 1,
    });
    // Half a turn about a point 5 m off, in 8 pieces. An arc of 22.5 degrees leaves its cubic by
    // 5 m * 0.3927^4 / 384 = 0.31 mm.
    const knots: number[] = Array.from({ length: 9 }, (_, index) => index / 8);
    const half: number = Math.PI / 2;
    const turning = (body: number): IAutoMovieResolvedPieces =>
      makeSegmentedCurves(
        body,
        knots,
        () => [5, 0, 0],
        () => [0, 0, 0],
        (t) => [0, AutoMovieGeometryMath.sin(half * t), 0, AutoMovieGeometryMath.cos(half * t)],
        (t) => [0, half * AutoMovieGeometryMath.cos(half * t), 0, -half * AutoMovieGeometryMath.sin(half * t)],
      );
    const read = (time: number) =>
      AutoMovieKinematicsContactReading.read({
        staging: {
          ...staging,
          staging: { ...staging.staging, tolerance: { distance: 1e-4, angle: 0.5, time } },
        },
        schedule,
        pieces: [turning(0), turning(1)],
        bodies: Int32Array.of(1),
        phase: 0,
      });

    const stopped = read(1);
    assert.equal(stopped.success, true);
    assert.deepEqual(stopped.warnings?.map(({ kind }) => kind), ["undecided"]);
    assert.equal(stopped.value[0]!.moves?.place?.times.length, 9);

    const halved = read(1e-4);
    assert.equal(halved.success, true);
    assert.equal(halved.warnings, undefined);
    assert.ok(halved.value[0]!.moves!.place!.times.length > 9);
  });

  test("a contact whose level directions are held never slides while it drifts, and one that leaves them open or bounded does", (): void => {
    const floor = slab("floor", square(5), { id: "floor", friction: 0.61 });
    const foot = slab("foot", square(0.1), { id: "foot", friction: 0.61 });
    const knots: readonly number[] = [0, 0.5, 1.0];
    // Simulate > 2 * tolerance.distance (0.04 m) pre-correction tangential drift on a fixed floor.
    const pieces: readonly IAutoMovieResolvedPieces[] = [
      makeSegmentedCurves(0, knots, () => [0, 0, 0], () => [0, 0, 0]),
      makeSegmentedCurves(
        1,
        knots,
        (t) => [0.16 * t * (1 - t), 0, 0],
        (t) => [0.16 * (1 - 2 * t), 0, 0],
        () => [1, 0, 0, 0],
        () => [0, 0, 0, 0],
      ),
    ];

    const readFor = (
      meet: "frames" | "surfaces",
      hold: Record<string, unknown>,
    ) => {
      const { staging, schedule } = relateBodies({
        bodies: [{ rig: floor, fixed: true }, { rig: foot }],
        relations: [{ id: "stand", a: SITE(0, 0), b: SITE(1, 0), meet }],
        end: 1.0,
      });
      const resolved = {
        ...staging,
        statements: staging.statements.map((stmt) =>
          stmt.statement.type === "relation"
            ? { ...stmt, statement: { ...stmt.statement, hold } }
            : stmt,
        ),
      };
      const res = AutoMovieKinematicsContactReading.read({
        staging: resolved,
        schedule,
        pieces,
        bodies: Int32Array.of(1),
        phase: 0,
      });
      assert.equal(res.success, true);
      assert.equal(res.value.length, 1);
      return res.value[0]!;
    };

    // Planted frame foothold (tangential x/z held): zero kinetic slides, contact stays on fixed floor.
    const planted = readFor("frames", {
      turnX: { type: "held", value: 180 },
    });
    assert.equal(planted.slides, undefined);
    assert.equal(planted.moves, null);

    // Explicitly rested tangential foothold also never emits kinetic slides.
    const rested = readFor("frames", {
      x: { type: "rested" },
      z: { type: "rested" },
      turnX: { type: "held", value: 180 },
    });
    assert.equal(rested.slides, undefined);
    assert.equal(rested.moves, null);

    // Open tangential hold DOES trace kinetic slides.
    const openSlide = readFor("frames", {
      x: { type: "open" },
      turnX: { type: "held", value: 180 },
    });
    assert.ok((openSlide.slides?.length ?? 0) > 0);
    assert.notEqual(openSlide.moves, null);

    // Bounded tangential hold DOES trace kinetic slides.
    const boundedSlide = readFor("frames", {
      x: { type: "bounded", least: -0.5, most: 0.5 },
      turnX: { type: "held", value: 180 },
    });
    assert.ok((boundedSlide.slides?.length ?? 0) > 0);

    // Two surfaces whose level directions are held do not slip, so a drift that no round has
    // repaired yet is no slide. The contact keeps its place, its static friction and its whole cone.
    for (const level of [{}, { x: { type: "rested" }, z: { type: "held", value: 0 } }]) {
      const drifting = readFor("surfaces", level);
      assert.equal(drifting.slides, undefined);
      assert.equal(drifting.moves, null);
      assert.ok(Math.abs(drifting.at.friction! - 0.61) < 1e-12);
    }

    // The same surfaces with an open or a bounded level direction DO trace kinetic slides.
    for (const x of [{ type: "open" }, { type: "bounded", least: -0.5, most: 0.5 }]) {
      const sliding = readFor("surfaces", { x });
      assert.ok((sliding.slides?.length ?? 0) > 0);
      assert.notEqual(sliding.moves, null);
    }
  });
});

test("a bearing plate translates even when its three turns cancel at every instant", (): void => {
  const plate = slab("plate", square(0.05));
  const rig: IAutoMovieRig = {
    ...plate,
    links: ["base", "first", "second", "slab"].map((id) => ({ ...plate.links[0]!, id })),
    joints: ["first", "second", "slab"].map((child, index) => ({
      id: "axis" + index, parent: ["base", "first", "second"][index]!, child,
      frame: { ...ORIGIN, position: { x: index === 0 ? 0 : 0.1, y: 0, z: 0 } },
      motion: { type: "axes", axes: [{ id: "z", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
    })),
  };
  const { staging, schedule } = relateBodies({
    bodies: [{ rig }, { rig: slab("box", square(0.02)) }],
    relations: [{
      id: "ride", a: { type: "fixed", body: 0, link: 3, site: 0, transform: ORIGIN }, b: SITE(1, 0),
    }],
    end: 1,
  });
  for (const turns of [2, 4]) {
    const pieces: IAutoMovieResolvedPieces[] = [
      {
        ...makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
        still: new Float64Array(3),
        coordinates: [1, -2, 1].map((scale) => ({
          kind: "scalar", width: 1, times: Float64Array.of(0, 1),
          coefficients: Float64Array.of(0, 360 * turns * scale, 0, 0),
        })),
      },
      makeSegmentedCurves(1, [0, 1], () => [0.2, 0, 0], () => [0, 0, 0], () => [1, 0, 0, 0]),
    ];
    for (const time of [1, 0.0001]) {
      const reader = preparePhaseContacts({
        staging: { ...staging, staging: { ...staging.staging, tolerance: { distance: 0.001, angle: 0.5, time } } },
        schedule, pieces, phase: 0, bodies: Int32Array.of(1),
      });
      const instant = reader.readInstant(0);
      const full = reader.readAt(0);
      assert.ok(instant.success && full.success);
      assert.deepEqual(instant.value, full.value.map(({ at }) => at));
      assert.equal(instant.warnings, undefined);
      if (time === 1) {
        assert.deepEqual(full.warnings?.map(({ kind }) => kind), ["undecided"]);
        continue;
      }
      assert.equal(full.warnings, undefined);
      const contact = full.value[0]!;
      assert.ok(contact.moves?.place);
      for (let i = 0; i <= 96; ++i) {
        const t = i / 96;
        const [x, y] = evaluateStagedCurve(contact.moves.place, t);
        const shift = 0.2 * (AutoMovieGeometryMath.cos(2 * Math.PI * turns * t) - 1);
        assert.ok(Math.abs(x! - shift) <= 0.0001 && Math.abs(y!) <= 0.0001);
        for (const corner of contact.at.corners)
          assert.ok(Math.abs(corner.x + x! - (0.2 + shift)) <= 0.0201);
      }
    }
  }
});

test("moving friction anchors share fixed slide samples in either reading order", (): void => {
  for (const count of [32, 64]) {
    const knots = Array.from({ length: count + 1 }, (_, i) => i / count);
    const { staging, schedule } = relateBodies({
      bodies: [{ rig: slab("floor", square(2)) }, { rig: slab("foot", square(0.1)) }],
      relations: [{ id: "slide", a: SITE(0, 0), b: SITE(1, 0) }],
      end: 1,
    });
    const statements = staging.statements.map((one) => one.statement.type === "relation"
      ? { ...one, statement: { ...one.statement, hold: { x: { type: "open" as const }, turnX: { type: "held" as const, value: 180 } } } }
      : one);
    const pieces = [
      makeSegmentedCurves(0, knots, () => [0, 0, 0], () => [0, 0, 0]),
      makeSegmentedCurves(1, knots, (t) => [t / 4, 0, 0], () => [0.25, 0, 0], () => [1, 0, 0, 0]),
    ];
    for (const times of [knots, [...knots].reverse()]) {
      let reads = 0;
      const reader = preparePhaseContacts({
        staging: { ...staging, statements }, schedule, bodies: Int32Array.of(1), phase: 0,
        pieces: pieces.map((piece) => ({
          ...piece,
          get still(): Float64Array {
            ++reads;
            return piece.still;
          },
        })),
      });
      for (const second of times) {
        const instant = reader.readInstant(second);
        assert.ok(instant.success);
        const [contact] = instant.value;
        assert.ok(contact?.slides);
        assert.equal(contact.slides.friction, 0.6);
        assert.equal(contact.slides.against.x, -1);
        const x = contact.corners.reduce((sum, corner) => sum + corner.x, 0) / contact.corners.length;
        assert.ok(Math.abs(x - second / 4) < 1e-12);
      }
      // Two bodies, nine readings per stretch including both sides of
      // each knot. The first outer reading can precede grid preparation.
      assert.ok(reads >= 2 * count * 9 && reads <= 2 * (count * 9 + 1), `${reads} pose reads`);
    }
  }
});

test("a sliding patch reverses friction at a velocity cut without changing its footprint", (): void => {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: slab("floor", square(1)), fixed: true }, { rig: slab("pad", square(0.05)) }],
    relations: [{ id: "slide", a: SITE(0, 0), b: SITE(1, 0), meet: "surfaces" }],
    end: 1,
  });
  const floor = makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]);
  const pad = makeSegmentedCurves(1, [0, 0.5, 1], () => [0, 0, 0], () => [0, 0, 0], () => [1, 0, 0, 0]);
  const place: IAutoMovieStagedCurve = {
    ...pad.place!,
    coefficients: Float64Array.of(
      0, 0.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0.125, -0.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ),
  };
  const statements = staging.statements.map((one) => one.statement.type !== "relation" ? one : {
    ...one, statement: { ...one.statement, hold: { x: { type: "open" as const } } },
  });
  const reader = preparePhaseContacts({
    staging: { ...staging, statements }, schedule,
    pieces: [floor, { ...pad, place }], bodies: Int32Array.of(1), phase: 0,
  });
  const full = reader.readAt(0);
  assert.ok(full.success);
  const source: AutoMovieKinematicsMassMovement.IPhase = {
    phase: 0, interval: { start: 0, end: 1 }, mass: 2, contacts: full.value, applied: [], inner: null,
  };
  for (const side of ["left", "right", "left"] as const) {
    const instant = reader.readInstant(0.5, side);
    assert.ok(instant.success);
    const [placed] = placeStretchContacts({ source, begin: 0, end: 1 }, 0.5, side);
    for (const contact of [instant.value[0]!, placed!]) {
      assert.equal(contact.slides?.against.x, side === "left" ? -1 : 1);
      const xs = contact.corners.map(({ x }) => x);
      assert.ok(Math.abs(Math.min(...xs) - 0.075) <= 1e-12);
      assert.ok(Math.abs(Math.max(...xs) - 0.175) <= 1e-12);
    }
  }
});

test("instantaneous load and sliding direction use the same side at a reversal", (): void => {
  const contact: AutoMovieKinematicsMassMovement.IContact = {
    at: {
      relation: 0, corners: [ORIGIN.position], normal: { x: 0, y: 1, z: 0 }, habit: null,
      share: null, force: 5, most: null, pull: null, friction: 0.5,
    },
    moves: null,
    load: {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(5, 2, 0, 0, 11, 0, 0, 0),
    },
    slides: [0, 1].map((start) => ({
      interval: { start, end: start + 1 }, friction: 0.25,
      against: {
        kind: "place", width: 3, times: Float64Array.of(start, start + 1),
        coefficients: Float64Array.of(start === 0 ? -1 : 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
      },
    })),
  };
  for (const side of ["right", "left", "right", "left"] as const) {
    const hit = readContactAt(contact, { begin: 1, end: 1, side }, 0);
    assert.equal(hit.force, side === "left" ? 7 : 11);
    assert.equal(hit.slides?.against.x, side === "left" ? -1 : 1);
    assert.deepEqual(hit, side === "left"
      ? readContactAt(contact, { begin: 0, end: 1 }, 1)
      : readContactAt(contact, { begin: 1, end: 2 }, 0));
    const source: AutoMovieKinematicsMassMovement.IPhase = {
      phase: 0, interval: { start: 0, end: 2 }, mass: 1, contacts: [contact], applied: [], inner: null,
    };
    for (const end of [1 + Number.EPSILON, 2]) {
      const stretch = { source, begin: 1, end };
      assert.deepEqual(placeStretchContacts(stretch, 1, side), [hit]);
    }
    const beside = side === "right" ? 1 - Number.EPSILON : 1 + Number.EPSILON;
    const [close] = placeStretchContacts({ source, begin: 0, end: 2 }, beside, side);
    assert.equal(close!.slides?.against.x, side === "right" ? -1 : 1);
  }
});

test("only an omitted friction lets the materials choose the sliding coefficient", (): void => {
  const pieces = [
    makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
    makeSegmentedCurves(1, [0, 1], (t) => [t / 4, 0, 0], () => [0.25, 0, 0], () => [1, 0, 0, 0]),
  ];
  const { staging, schedule } = relateBodies({
    bodies: [
      { rig: slab("floor", square(1), { id: "floor", friction: 0.5, sliding: 0.25 }) },
      { rig: slab("box", square(0.05), { id: "box", friction: 0.75, sliding: 0.5 }) },
    ],
    relations: [{ id: "slide", a: SITE(0, 0), b: SITE(1, 0) }],
    end: 1,
  });
  for (const [friction, fromMaterial, sliding] of [
    [0.625, true, 0.375], [0.625, false, 0.625], [0.6250000000000001, false, 0.6250000000000001], [0, false, 0],
  ] as const) {
    const statements = staging.statements.map((one) => one.statement.type === "relation"
      ? {
          ...one, ...(fromMaterial && { materialFriction: true as const }),
          statement: { ...one.statement, friction, hold: { x: { type: "open" as const }, turnX: { type: "held" as const, value: 180 } } },
        }
      : one);
    const reader = preparePhaseContacts({ staging: { ...staging, statements }, schedule, pieces, phase: 0, bodies: Int32Array.of(1) });
    const contact = reader.readInstant(0.5);
    assert.ok(contact.success);
    assert.equal(contact.value[0]!.friction, friction);
    assert.equal(contact.value[0]!.slides?.friction, sliding);
  }
});

test("unrelated fixed sides read both sites in order without building body sets", (): void => {
  const reads: number[] = [];
  let stop: number = -1;
  const failure: Error = new Error("site unavailable");
  const side = (body: number): IAutoMovieResolvedFrame => ({
    type: "fixed", body, link: 0, transform: ORIGIN,
    get site(): number {
      reads.push(body);
      if (body === stop) throw failure;
      return 0;
    },
  });
  const { staging, schedule } = relateBodies({
    bodies: ["floor", "box"].map((id) => ({ rig: slab(id, square(1)) })),
    relations: [{ id: "pair", a: side(0), b: side(1) }],
    end: 1,
  });
  const prepare = (bodies: Int32Array): ReturnType<typeof preparePhaseContacts> =>
    preparePhaseContacts({ staging, schedule, pieces: [], bodies, phase: 0 });
  for (const bodies of [new Int32Array(), Int32Array.of(0, 1)]) {
    reads.length = 0;
    const watched: watchHost.IWatched<ReturnType<typeof preparePhaseContacts>> =
      watchHost(Set.prototype, "add", () => prepare(bodies));
    assert.deepEqual(watched.calls, Array.from(bodies, (body) => [body]));
    assert.deepEqual(reads, [0, 1]);
    assert.deepEqual(watched.value.readAt(0), { success: true, value: [] });
    assert.deepEqual(watched.value.readInstant(1), { success: true, value: [] });
  }
  for (const failing of [0, 1]) {
    stop = failing;
    reads.length = 0;
    assert.throws(() => prepare(new Int32Array()), (error: unknown) => error === failure);
    assert.deepEqual(reads, stop === 0 ? [0] : [0, 1]);
  }
  for (const body of [-1, -0, 1]) {
    const frame: IAutoMovieResolvedFrame = {
      type: "fixed", body, link: body < 0 ? -1 : 0, site: -1, transform: ORIGIN,
    };
    const pending: takeRelationSide.Pending | null = takeRelationSide.prepare(staging, frame, []);
    assert.ok(pending && "held" in pending);
    assert.deepEqual(pending.bodies, body < 0 ? [] : [body === 0 ? 0 : body]);
    const complete: ReturnType<typeof takeRelationSide> = takeRelationSide(staging, frame);
    assert.ok(complete.success);
    assert.deepEqual(takeRelationSide.complete(pending), complete.value);
    assert.ok(Object.is(complete.value.body, body));
  }
  const offset: IAutoMovieResolvedFrame = {
    type: "derived",
    rule: { type: "offset", from: { type: "world" }, by: ORIGIN },
    of: [SITE(1, 0)],
    bodies: Int32Array.of(1, 0, 1),
    statements: new Int32Array(),
    moment: -1,
  };
  const pending: takeRelationSide.Pending | null = takeRelationSide.prepare(staging, offset, []);
  assert.ok(pending);
  assert.deepEqual(pending.bodies, [1, 0]);
  const placed: ReturnType<typeof takeRelationSide> = takeRelationSide(staging, offset);
  assert.ok(placed.success);
  assert.deepEqual(takeRelationSide.complete(pending), placed.value);
});

test("unstated site materials contribute no friction and require no search", (): void => {
  const pieces = [
    makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0]),
    makeSegmentedCurves(1, [0, 1], (t) => [t / 4, 0, 0], () => [0.25, 0, 0], () => [1, 0, 0, 0]),
  ];
  for (const [floor, box, friction, sliding] of [
    [false, false, null, null], [true, false, 0.5, 0.25], [false, true, 0.75, 0.5], [true, true, 0.625, 0.375],
  ] as const) {
    const { staging, schedule } = relateBodies({
      bodies: [
        { rig: slab("floor", square(1), { id: "floor", friction: 0.5, sliding: 0.25 }) },
        { rig: slab("box", square(0.05), { id: "box", friction: 0.75, sliding: 0.5 }) },
      ],
      relations: [{ id: "slide", a: SITE(0, 0), b: SITE(1, 0) }],
      end: 1,
    });
    let unknown = 0;
    const bodies = staging.bodies.map((one, i) => {
      if (i === 0 ? floor : box) return one;
      const { rig } = one;
      const { id, on, surface } = rig.rig.sites![0]!;
      return {
        ...one,
        rig: {
          ...rig,
          rig: {
            ...rig.rig, sites: [{ id, on, surface }],
            get materials() {
              ++unknown;
              return rig.rig.materials!;
            },
          },
        },
      };
    });
    const statements = staging.statements.map((one) => one.statement.type === "relation"
      ? { ...one, statement: { ...one.statement, hold: { x: { type: "open" as const }, turnX: { type: "held" as const, value: 180 } } } }
      : one);
    const reader = preparePhaseContacts({
      staging: { ...staging, bodies, statements }, schedule, pieces, phase: 0, bodies: Int32Array.of(1),
    });
    for (const second of [0.75, 0.25, 0.75]) {
      const found = reader.readInstant(second);
      assert.ok(found.success);
      assert.equal(found.value[0]!.friction, friction);
      assert.equal(found.value[0]!.slides?.friction ?? null, sliding);
    }
    assert.equal(unknown, 0);
  }
});

test.each([0, 0.025, -0.2, 0.0138585, -0.0038014, 0.0059171])("a rigid link attachment transmits a couple at offset %d while a hinge does not", (z) => {
  const link = (body: number): IAutoMovieResolvedFrame => ({
    type: "fixed", body, link: 0, site: -1, transform: { ...ORIGIN, position: { x: 0, y: 0, z } },
  });
  const { staging, schedule } = relateBodies({
    bodies: ["carrier", "load"].map((id) => ({ rig: slab(id, { type: "point" }) })),
    relations: [{ id: "mount", a: link(0), b: link(1), lead: 1 }],
    end: 1,
  });
  const pieces = [0, 1].map((body) =>
    makeSegmentedCurves(body, [0, 1], (t) => [14 + 2 * t, 1, 2], () => [2, 0, 0]));
  const zero = ORIGIN.position;
  for (const joint of ["point", "hinge", "rigid"]) {
    const statements = staging.statements.map((one) => {
      if (one.statement.type !== "relation") return one;
      if (joint === "point") return { ...one, frames: [SITE(0, 0), SITE(1, 0)] };
      return joint === "hinge"
        ? { ...one, statement: { ...one.statement, hold: { turnX: { type: "open" as const } } } }
        : one;
    });
    const reader = preparePhaseContacts({
      staging: { ...staging, statements }, schedule, pieces, phase: 0, bodies: Int32Array.of(1),
    });
    for (const t of [0, 0.5, 1]) {
      const read = reader.readInstant(t);
      assert.ok(read.success);
      assert.equal(read.value.length, 1);
      for (const arm of new Set([0, 0.025, z])) {
        const question = AutoMovieKinematicsMassSupport.measure({
          contacts: read.value, mass: 2, gravity: { x: 0, y: -9.81, z: 0 },
          centre: { x: 14 + 2 * t, y: 1, z: 2 + (joint === "point" ? 0 : z) + arm },
          acceleration: zero, turning: zero, force: zero, moment: zero, tolerance: 1e-5, loads: true,
        });
        assert.ok(question.success);
        if (joint !== "rigid" && arm === 0.025) assert.ok(question.value.reserve < -0.024, String(question.value.reserve));
        else if (joint !== "rigid" && arm !== 0)
          assert.ok(question.value.reserve < -Math.abs(arm) + 1e-5, String(question.value.reserve));
        else {
          assert.ok(question.value.reserve >= 0 && question.value.loads !== null, JSON.stringify(question.value));
          const [load] = question.value.loads;
          assert.ok(load);
          assert.ok(Math.abs(load.force.y - 19.62) < 1e-5);
          const dz = load.point.z - (2 + (joint === "point" ? 0 : z) + arm);
          assert.ok(Math.abs(load.moment.x - dz * load.force.y + (load.point.y - 1) * load.force.z) < 1e-5);
        }
      }
    }
  }
});

test("a frame held in all translations off its site surface bears as a bilateral joint while an in-plane offset stays one-sided", (): void => {
  const halfTurnZ = { x: 0, y: 0, z: Math.SQRT1_2, w: -Math.SQRT1_2 };
  const palmRig: IAutoMovieRig = slab("palm", square(0.05), { id: "skin", friction: 0.6 });
  const barRig: IAutoMovieRig = {
    type: "rig",
    id: "bar",
    materials: [{ id: "steel", friction: 0.6 }],
    links: [{
      id: "bar",
      mass: { mass: 2, centre: { x: 0.04, y: 0, z: 0.06 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
      solids: [],
    }],
    sites: [{
      id: "grip",
      on: { type: "link", id: "bar", frame: ORIGIN },
      surface: { type: "line", points: [{ x: -0.04, y: 0, z: 0 }, { x: 0.04, y: 0, z: 0 }], closed: false, radius: 0.02 },
      material: "steel",
    }],
  };
  const pieces = [
    makeSegmentedCurves(0, [0, 1], () => [0, 0, 0], () => [0, 0, 0], () => [halfTurnZ.x, halfTurnZ.y, halfTurnZ.z, halfTurnZ.w]),
    makeSegmentedCurves(1, [0, 1], () => [0.02, 0, 0], () => [0, 0, 0], () => [halfTurnZ.x, halfTurnZ.y, halfTurnZ.z, halfTurnZ.w]),
  ];
  const measureGrip = (
    offset: { readonly x: number; readonly y: number; readonly z: number },
    hold: Record<string, unknown>,
  ) => {
    const a: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 0,
      site: 0,
      transform: { position: offset, rotation: ORIGIN.rotation },
    };
    const b: IAutoMovieResolvedFrame = SITE(1, 0);
    const { staging, schedule } = relateBodies({
      bodies: [{ rig: palmRig }, { rig: barRig }],
      relations: [{ id: "grip", a, b }],
      end: 1,
    });
    const statements = staging.statements.map((one) =>
      one.statement.type === "relation"
        ? { ...one, statement: { ...one.statement, hold } }
        : one,
    );
    const reader = preparePhaseContacts({
      staging: { ...staging, statements }, schedule, pieces, phase: 0, bodies: Int32Array.of(1),
    });
    const found = reader.readInstant(0.5);
    assert.ok(found.success);
    return found.value[0]!;
  };

  const bounded = { type: "bounded" as const, least: -15, most: 15 };
  const firm = measureGrip(
    { x: 0, y: 0.02, z: 0 },
    { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 }, turnX: bounded, turnY: bounded, turnZ: bounded },
  );
  assert.equal(firm.normal, null, "firm offset frame joint must be bilateral (normal: null)");
  assert.ok(firm.corners.length >= 3, `firm grasp must keep patch corners to resist torque: ${firm.corners.length}`);
  const borne = AutoMovieKinematicsMassSupport.measure({
    contacts: [firm], mass: 2, gravity: { x: 0, y: -9.81, z: 0 },
    centre: { x: 0.06, y: 0, z: 0.06 }, acceleration: { x: 0, y: 0, z: 0 },
    turning: { x: 0, y: 0, z: 0 }, force: { x: 0, y: 0, z: 0 }, moment: { x: 0, y: 0, z: 0 },
    tolerance: 1e-3, loads: true,
  });
  assert.ok(borne.success && borne.value.reserve >= 0 && borne.value.loads !== null, JSON.stringify(borne));

  const freeSpin = measureGrip(
    { x: 0, y: 0.02, z: 0 },
    { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 }, turnX: { type: "open" }, turnY: bounded, turnZ: bounded },
  );
  assert.equal(freeSpin.normal, null, "free-spin offset frame joint must be bilateral");
  assert.equal(freeSpin.corners.length, 2, "open rotation keeps the bar's 2-corner line segment");

  // Point-site hand firmly gripping a cylindrical line site (radius > 0) also resists torque about the bar axis.
  const pointPalmRig: IAutoMovieRig = slab("palm", { type: "point" }, { id: "skin", friction: 0.6 });
  const pointGripRel = relateBodies({
    bodies: [{ rig: pointPalmRig }, { rig: barRig }],
    relations: [{ id: "grip", a: { type: "fixed", body: 0, link: 0, site: 0, transform: { position: { x: 0, y: 0.02, z: 0 }, rotation: ORIGIN.rotation } }, b: SITE(1, 0) }],
    end: 1,
  });
  const pointStatements = pointGripRel.staging.statements.map((one) =>
    one.statement.type === "relation"
      ? { ...one, statement: { ...one.statement, hold: { x: { type: "held" as const, value: 0 }, y: { type: "held" as const, value: 0 }, z: { type: "held" as const, value: 0 }, turnX: bounded, turnY: bounded, turnZ: bounded } } }
      : one,
  );
  const pointContact = preparePhaseContacts({
    staging: { ...pointGripRel.staging, statements: pointStatements }, schedule: pointGripRel.schedule, pieces, phase: 0, bodies: Int32Array.of(1),
  }).readInstant(0.5);
  assert.ok(pointContact.success && pointContact.value[0]!.normal === null && pointContact.value[0]!.corners.length === 4);
  const pointBorne = AutoMovieKinematicsMassSupport.measure({
    contacts: [pointContact.value[0]!], mass: 2, gravity: { x: 0, y: -9.81, z: 0 },
    centre: { x: 0.06, y: 0, z: 0.06 }, acceleration: { x: 0, y: 0, z: 0 },
    turning: { x: 1, y: 1, z: 1 }, force: { x: 0, y: 0, z: 0 }, moment: { x: 0, y: 0, z: 0 },
    tolerance: 1e-3, loads: true,
  });
  assert.ok(pointBorne.success && pointBorne.value.reserve >= 0 && pointBorne.value.loads !== null, JSON.stringify(pointBorne));

  // Negative control: an in-plane shift on the patch stays a one-sided pressing contact.
  const flat = measureGrip({ x: 0.01, y: 0, z: 0 }, {});
  assert.ok(flat.normal !== null && flat.normal.x > 0.99, `in-plane offset must keep patch normal: ${JSON.stringify(flat.normal)}`);
  const pulled = AutoMovieKinematicsMassSupport.measure({
    contacts: [flat], mass: 2, gravity: { x: 9.81, y: 0, z: 0 },
    centre: { x: 0, y: 0, z: 0 }, acceleration: { x: 0, y: 0, z: 0 },
    turning: { x: 0, y: 0, z: 0 }, force: { x: 0, y: 0, z: 0 }, moment: { x: 0, y: 0, z: 0 },
    tolerance: 1e-3, loads: false,
  });
  assert.ok(pulled.success && pulled.value.reserve < 0, "one-sided patch cannot pull against its normal");
});
