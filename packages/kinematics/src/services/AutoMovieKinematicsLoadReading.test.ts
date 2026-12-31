import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { AutoMovieKinematicsConditionJudging } from "./AutoMovieKinematicsConditionJudging";
import { AutoMovieKinematicsLoadReading } from "./AutoMovieKinematicsLoadReading";
import { measureMotion } from "../internal/motion-measuring/measureMotion";
import { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";

// The torso and both pairs of legs put the line of weight here along Z.
const centre: number = (40 * 0.5 + 160 + 50 * 1.3 - 50 * 0.3) / 480;
const on = (body: number): IAutoMovieResolvedFrame => ({
  type: "fixed",
  body,
  link: 0,
  site: -1,
  transform: {
    position: { x: body === 0 ? 1 : 0, y: 0, z: centre },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
});

/** One body that a relation holds on the ground from 0 to 1 s. */
const stand = (
  rig: IAutoMovieRig,
  held = true,
): Pick<AutoMovieKinematicsLoadReading.IProps, "staging" | "schedule" | "motion"> => {
  const { staging, schedule }: relateBodies.IRelated = relateBodies({
    end: 2,
    bodies: [{ rig: GROUND_RIG, fixed: true }, { rig }],
    relations: held ? [{ id: "held", a: on(0), b: on(1), lead: 1, to: 1 }] : [],
  });
  const motion: IAutoMovieStagedMotion = acceptStaged(
    AutoMovieKinematicsMotionWriting.write({
      staging,
      schedule,
      pieces: standBodies({ staging, schedule }),
      loose: [],
      events: [],
    }),
  );
  return { staging, schedule, motion };
};

/** A resolved question about the normal force during the first relation. */
function forceLimit(held: IAutoMovieResolvedStatement): IAutoMovieResolvedStatement {
  return {
    ...held,
    address: { path: ["limit"], passes: [] },
    frames: [],
    moments: Int32Array.of(held.from, held.to),
    statements: Int32Array.of(0),
    statement: {
      type: "condition", id: "limit",
      when: {
        type: "interval",
        from: { type: "edge", statement: "held", side: "begin" },
        to: { type: "edge", statement: "held", side: "end" },
      },
      that: {
        type: "within", measure: { type: "load", relation: "held", part: "normal" },
        within: { most: 5000 }, tolerance: 0.01,
      },
    },
  };
}

describe("Load of the relations of a motion at one second", (): void => {
  test.each([8, 16])("only an active relation needs bearing work on %i reads", (count) => {
    const given = stand(FOUR_LEGGED_RIG);
    let statements = 0;
    let bearings = 0;
    let loads = 0;
    const staging = {
      ...given.staging,
      get statements() { ++statements; return given.staging.statements; },
      staging: {
        ...given.staging.staging,
        get gravity() { ++bearings; return given.staging.staging.gravity; },
        get tolerance() { ++loads; return given.staging.staging.tolerance; },
      },
    };
    const free = stand(FOUR_LEGGED_RIG, false);
    const empty = { ...free, staging: {
      ...free.staging,
      get statements() { ++statements; return free.staging.statements; },
      staging: {
        ...free.staging.staging,
        get gravity() { ++bearings; return free.staging.staging.gravity; },
        get tolerance() { ++loads; return free.staging.staging.tolerance; },
      },
    } };
    const inactive = { ...given, staging };
    const none = AutoMovieKinematicsLoadReading.prepare(empty);
    const reader = AutoMovieKinematicsLoadReading.prepare(inactive);
    const cold = [statements, bearings, loads];
    for (let i = 0; i < count; ++i) {
      const second = 1 + i / count;
      const first = none.read(second, "right");
      assert.deepEqual(first, []);
      assert.notEqual(first, none.read(second, "right"));
      assert.deepEqual(reader.read(second, "right"), [null]);
      assert.deepEqual(AutoMovieKinematicsLoadReading.read({ ...inactive, second, side: "right" }), [null]);
      assert.deepEqual(AutoMovieKinematicsLoadReading.read({ ...empty, second, side: "right" }), []);
      assert.deepEqual(AutoMovieKinematicsLoadReading.over({
        ...inactive, interval: { start: second, end: 2 }, most: 0, relation: 0,
      }), { second: null, missing: null });
    }
    const absent = [statements, bearings, loads];
    const [weight] = reader.read(1, "left");
    assert.ok(weight?.type === "loaded");
    assert.equal(weight.force.y, 480 * 9.81);
    const active = [statements, bearings, loads];
    assert.ok(statements > 0 && loads > 0);
    for (let i = 0; i < count; ++i) {
      assert.deepEqual(reader.read(i / count, "right"), [weight]);
      assert.deepEqual(reader.read(1, "right"), [null]);
    }
    assert.deepEqual({ cold, absent, active, after: [statements, bearings, loads] },
      { cold: [0, 0, 0], absent: [0, 0, 0], active: [statements, 1, loads], after: active });
  });

  test.each([8, 16])("a stationary overload needs no cut scan for %i force bounds", (count) => {
    const given = stand(FOUR_LEGGED_RIG);
    let cuts = 0;
    const bodies = given.motion.bodies.map((body) => {
      const coordinates = body.coordinates.slice();
      Object.defineProperty(coordinates, "keys", {
        value() { ++cuts; return body.coordinates.keys(); },
      });
      return { ...body, coordinates };
    });
    const motion = { ...given.motion, bodies };
    const over = (most: number, source = motion) => AutoMovieKinematicsLoadReading.over({
      ...given, motion: source, relation: 0, interval: { start: 0, end: 1 }, most,
    });
    for (let i = 0; i < count; ++i)
      assert.deepEqual(over(480 * 9.81 + i - 1), { second: i === 0 ? 0 : null, missing: null });
    const stationary = cuts;
    // A changing trajectory still needs the interior cuts.
    const curves = motion.curves.slice();
    const place = bodies[1]!.placements[0]!.place;
    const curve = curves[place]!;
    const coefficients = curve.coefficients.slice();
    coefficients[1] = 0.01;
    curves[place] = { ...curve, coefficients };
    over(1e9, { ...motion, curves });
    assert.ok(cuts > stationary);
    const moving = cuts;
    curves[place] = {
      ...curve, times: Float64Array.of(0, 0.5),
      terminal: Float64Array.of(curve.coefficients[0]! + 1, curve.coefficients[4]!, curve.coefficients[8]!),
    };
    over(1e9, { ...motion, curves });
    assert.ok(cuts > moving, "an interior held jump is not a standing phase");
    assert.equal(stationary, 0);
  });

  test.each([8, 16])("one standing force answers %i changing bounds across a gravity edit and undo", (count) => {
    const given = stand(FOUR_LEGGED_RIG);
    for (const y of [-9.81, -5, -9.81]) {
      const gravity = { x: 0, y, z: 0 };
      const staging = { ...given.staging, staging: { ...given.staging.staging, gravity } };
      let preparations = 0;
      const input = {
        ...given, staging: { ...staging, staging: {
          ...staging.staging, get gravity() { ++preparations; return gravity; },
        } },
      };
      const { over } = AutoMovieKinematicsLoadReading.prepare(input);
      assert.deepEqual(over({ relation: 0, interval: { start: 1, end: 2 }, most: 0 }), { second: null, missing: null });
      assert.equal(preparations, 0);
      for (let i = 0; i < count; ++i) {
        const start = i % 2 === 0 ? i / (2 * count) : (count - i) / (2 * count);
        const most = i % 3 === 0 ? 3500 : i % 3 === 1 ? 5000 : 1000;
        const query = { relation: 0, interval: { start, end: 1 }, most };
        const result = over(query);
        assert.deepEqual(result, { second: -480 * y > most ? start : null, missing: null });
        assert.deepEqual(result, AutoMovieKinematicsLoadReading.over({ ...given, staging, ...query }));
      }
      assert.equal(preparations, 1);
    }
  });

  test("a stationary load is weighed once for each search, condition, range and trace", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    let reads: number = 0;
    const staging = {
      ...given.staging,
      bodies: given.staging.bodies.map((body) => ({
        ...body,
        rig: { ...body.rig, rig: {
          ...body.rig.rig,
          links: body.rig.rig.links.map((link) => ({
            ...link,
            get mass() {
              ++reads;
              return link.mass;
            },
          })),
        } },
      })),
    };
    const props = {
      ...given, staging, interval: { start: 0, end: 1 }, side: "right" as const,
      statement: forceLimit(staging.statements[0]!), measure: 0,
    };
    const over = (most: number) => AutoMovieKinematicsLoadReading.over({ ...props, relation: 0, most });
    assert.deepEqual(over(1), { second: 0, missing: null });
    const once: number = reads;
    assert.ok(once > 0);
    reads = 0;
    assert.deepEqual(over(1e9), { second: null, missing: null });
    assert.equal(reads, once);
    reads = 0;
    const judged = acceptStaged(AutoMovieKinematicsConditionJudging.judge({ ...props, first: false }));
    assert.deepEqual(judged.windows.map(({ outcome }) => outcome.type), ["met"]);
    assert.equal(reads, once);
    reads = 0;
    const measured = acceptStaged(measureMotion({
      ...props, question: null, resolution: 0.01,
    }));
    const weight: number = 480 * 9.81;
    assert.deepEqual(measured.spans, [{
      type: "known", interval: props.interval, least: weight, most: weight, first: weight, last: weight, by: "samples",
    }]);
    assert.equal(reads, once);
    reads = 0;
    const trace = acceptStaged(AutoMovieKinematicsMotionMeasuring.trace({ ...props, tolerance: 0.01 }));
    assert.equal(trace.values.coefficients[0], weight);
    assert.equal(reads, once);
  });

  test("a missing, mistyped or incomplete relation leaves its load condition untested", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    const held = given.staging.statements[0]!;
    const statement = forceLimit(held);
    for (const statements of [[], [{ ...statement, address: held.address }], [{ ...held, frames: [] }]]) {
      const judged = acceptStaged(AutoMovieKinematicsConditionJudging.judge({
        ...given, staging: { ...given.staging, statements }, interval: { start: 0, end: 1 },
        statement, side: "right", first: false,
      }));
      assert.deepEqual(judged.windows.map(({ outcome }) => outcome), [
        { type: "untested", missing: statements.length ? "staging relation held" : "staging relation 0" },
      ]);
    }
  });

  test("a body at rest is held with its weight, and by nothing once the relation ends", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    // 480 kilograms under the gravity of the staging.
    const weight: number = 480 * 9.81;
    const [load] = AutoMovieKinematicsLoadReading.read({ ...given, second: 0.5, side: "right" });
    assert.ok(load?.type === "loaded");
    const { x, y, z } = load.force;
    assert.ok(AutoMovieGeometryMath.hypot(x, z) < 1e-6 * weight);
    assert.ok(Math.abs(y - weight) < 0.01 * weight);
    assert.deepEqual(AutoMovieKinematicsLoadReading.read({ ...given, second: 1.5, side: "right" }), [null]);
  });

  test("a dynamic load follows the played side through events, frame reads and seeks", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    const place = given.motion.bodies[1]!.placements[0]!.place;
    // A vertical excursion from rest with a positive, negative and positive
    // acceleration. The body comes back to its starting height at release.
    const curves = given.motion.curves.map((curve, i) => {
      if (i !== place) return curve;
      const coefficients = new Float64Array(48);
      for (let n = 0; n < 4; ++n) coefficients.set(curve.coefficients, 12 * n);
      coefficients.set([0, 0, 0.5, 0], 16);
      coefficients.set([1 / 32, 0.25, -1, 0], 28);
      coefficients.set([1 / 32, -0.25, 0.5, 0], 40);
      return { ...curve, times: Float64Array.of(0, 0.25, 0.5, 0.75, 1), coefficients };
    });
    const motion = { ...given.motion, curves };
    const props = { ...given, motion };
    const play = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const loads = AutoMovieKinematicsLoadReading.prepare(props);
    const seconds = [...new Set([
      ...Array.from({ length: 60 }, (_, i) => i / 30),
      ...motion.events.map((event) => event.second), 0.25, 0.5, 0.75, 1, 2,
    ])].sort((a, b) => a - b);
    const requests = seconds.flatMap((second) =>
      (second === 0 ? ["right" as const] : second === 2 ? ["left" as const] : ["left", "right"] as const)
        .map((side) => ({ second, side, rates: true })),
    );
    const forward = play.batch(requests);
    for (const i of [...requests.keys(), ...Array.from(requests.keys()).reverse()]) {
      const request = requests[i]!;
      const { second, side } = request;
      const pose = play.read(request);
      assert.deepEqual(pose, forward[i]);
      const after = (cut: number) => second > cut || (second === cut && side === "right");
      const held = !after(1);
      assert.deepEqual([...pose.relations], held ? [0] : []);
      const result = loads.read(second, side);
      assert.deepEqual(result, AutoMovieKinematicsLoadReading.read({ ...props, second, side }));
      const [load] = result;
      if (!held) {
        assert.equal(load, null);
        continue;
      }
      const acceleration = !after(0.25) ? 0 : after(0.5) && !after(0.75) ? -2 : 1;
      assert.ok(load?.type === "loaded");
      assert.ok(Math.abs(load.force.y - 480 * (9.81 + acceleration)) < 1e-6);
      if (second === 0.5) {
        const body = pose.bodies[1]!;
        assert.ok(body.type === "present");
        assert.equal(body.frames[1], 1 / 32);
        assert.equal(body.velocities![1], 0.25);
      }
    }
  });

  test("a force that is over its bound from the begin is found there, and one below it nowhere", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    const over = (most: number): AutoMovieKinematicsLoadReading.IOver =>
      AutoMovieKinematicsLoadReading.over({ ...given, relation: 0, interval: { start: 0, end: 2 }, most });
    assert.deepEqual(over(1), { second: 0, missing: null });
    assert.deepEqual(over(1e9), { second: null, missing: null });
  });

  test("an unresolved active occurrence names what is missing and stays inactive outside its interval", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    const relation = given.motion.relations[0]!;
    const statement = { path: ["unresolved"], passes: [3] };
    const props = {
      ...given,
      motion: { ...given.motion, relations: [{ ...relation, statement }] },
    };
    const reader = AutoMovieKinematicsLoadReading.prepare(props);
    const missing: string = "staging relation unresolved#3";
    const expected = [{ type: "unknown", missing }];
    assert.deepEqual(reader.read(0.5, "right"), expected);
    assert.deepEqual(reader.read(1, "left"), expected);
    assert.deepEqual(reader.read(1, "right"), [null]);
    assert.deepEqual(AutoMovieKinematicsLoadReading.read({ ...props, second: 0.5, side: "right" }), expected);
    const interval = { start: 0, end: 1 };
    const over = (index: number) =>
      AutoMovieKinematicsLoadReading.over({ ...props, relation: index, interval, most: 1 });
    assert.deepEqual(over(0), { second: null, missing });
    assert.deepEqual(over(1), { second: null, missing: "relation 1 in the motion" });
  });

  test("a crossing between adjacent seconds is visible on either side of a cut without a stalled midpoint", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    const start: number = 0.5;
    const span: number = Number.EPSILON / 2;
    const end: number = start + span;
    const index: number = given.motion.bodies[1]!.placements[0]!.place;
    const curve = given.motion.curves[index]!;
    const base: Float64Array = curve.coefficients;
    const rising: Float64Array = base.slice();
    // The vertical acceleration of the cubic reaches 1 m/s² at the left limit.
    rising[7] = 1 / (6 * span);
    const curves = given.motion.curves.map((one, number) => number !== index ? one : {
      ...curve,
      times: Float64Array.of(0, start, end, 1),
      coefficients: Float64Array.from([...base, ...rising, ...base]),
    });
    const props = {
      ...given,
      motion: { ...given.motion, curves },
      staging: {
        ...given.staging,
        staging: {
          ...given.staging.staging,
          tolerance: { ...given.staging.staging.tolerance, time: span / 2 },
        },
      },
    };
    const reader = AutoMovieKinematicsLoadReading.prepare(props);
    const force = (second: number, side: "left" | "right"): number => {
      const [load] = reader.read(second, side);
      assert.ok(load?.type === "loaded");
      return load.force.y;
    };
    const most: number = 4900;
    assert.ok(force(start, "right") < most);
    assert.ok(force(end, "left") > most);
    assert.ok(force(end, "right") < most);
    for (const interval of [{ start, end }, { start: 0, end: 1 }]) {
      let guards: number = 0;
      const tolerance = props.staging.staging.tolerance;
      const result = AutoMovieKinematicsLoadReading.over({
        ...props,
        staging: {
          ...props.staging,
          staging: {
            ...props.staging.staging,
            tolerance: {
              ...tolerance,
              get time(): number {
                // This bracket has no interior binary64 second. Abort a repeated subdivision.
                assert.ok(++guards <= 12, "the load bracket did not shrink");
                return tolerance.time;
              },
            },
          },
        },
        relation: 0, interval, most,
      });
      assert.deepEqual(result, { second: end, missing: null });
      assert.deepEqual(reader.over({ relation: 0, interval, most }), result);
    }
  });

  test("repeated statement occurrences with the same address path and different passes resolve distinctly", (): void => {
    const lightRig: IAutoMovieRig = {
      type: "rig",
      id: "crate",
      materials: [],
      sites: [],
      links: [
        {
          id: "body",
          mass: {
            mass: 100,
            centre: { x: 0, y: 0.5, z: 0 },
            moments: { x: 1, y: 1, z: 1 },
            products: { x: 0, y: 0, z: 0 },
          },
          solids: [],
        },
      ],
    };
    const groundAt = (x: number, z: number): IAutoMovieResolvedFrame => ({
      type: "fixed",
      body: 0,
      link: 0,
      site: -1,
      transform: {
        position: { x, y: 0, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    });
    const crateFrame: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 2,
      link: 0,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const { staging, schedule }: relateBodies.IRelated = relateBodies({
      end: 2,
      bodies: [
        { rig: GROUND_RIG, fixed: true },
        { rig: FOUR_LEGGED_RIG, id: "heavy" },
        { rig: lightRig, id: "light" },
      ],
      relations: [
        { id: "pass0", a: groundAt(1, centre), b: on(1), lead: 1, to: 1 },
        { id: "pass1", a: groundAt(2, 0), b: crateFrame, lead: 1, to: 1 },
      ],
    });
    const motion: IAutoMovieStagedMotion = acceptStaged(
      AutoMovieKinematicsMotionWriting.write({
        staging,
        schedule,
        pieces: standBodies({ staging, schedule }),
        loose: [],
        events: [],
      }),
    );

    // Assign identical `address.path` with distinct `address.passes` (`[0]` vs `[1]`), plus a trailing
    // duplicate of `[0]` so first-occurrence-wins semantics (matching `sameAddress`) are also guarded.
    const pass0Address: IAutoMovieStagingAddress = { path: ["repeat", "held"], passes: [0] };
    const pass1Address: IAutoMovieStagingAddress = { path: ["repeat", "held"], passes: [1] };
    const statements = [
      { ...staging.statements[0]!, address: pass0Address },
      { ...staging.statements[1]!, address: pass1Address },
      ...staging.statements.slice(2),
      { ...staging.statements[1]!, address: pass0Address },
    ];
    const sharedPathStaging = { ...staging, statements };
    const sharedPathMotion: IAutoMovieStagedMotion = {
      ...motion,
      relations: [
        { ...motion.relations[0]!, statement: pass0Address },
        { ...motion.relations[1]!, statement: pass1Address },
      ],
    };

    const readOnce = AutoMovieKinematicsLoadReading.read({
      staging: sharedPathStaging,
      schedule,
      motion: sharedPathMotion,
      second: 0.5,
      side: "right",
    });
    const prepared = AutoMovieKinematicsLoadReading.prepare({
      staging: sharedPathStaging,
      schedule,
      motion: sharedPathMotion,
    });
    const readPrepared = prepared.read(0.5, "right");

    assert.equal(readOnce.length, 2);
    assert.deepEqual(readPrepared, readOnce);
    assert.ok(readOnce[0]?.type === "loaded");
    assert.ok(readOnce[1]?.type === "loaded");
    // Pass [0] holds the 480 kg body; pass [1] holds the 100 kg body.
    assert.ok(
      Math.abs(readOnce[0].force.y - 480 * 9.81) < 0.01 * 480 * 9.81,
      `pass [0] expected ~${480 * 9.81} N, got ${readOnce[0].force.y}`,
    );
    assert.ok(
      Math.abs(readOnce[1].force.y - 100 * 9.81) < 0.01 * 100 * 9.81,
      `pass [1] expected ~${100 * 9.81} N, got ${readOnce[1].force.y}`,
    );
  });

  test("prepare builds bearing preparation once across multiple timestamp reads", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    let phaseReads: number = 0;
    const reader = AutoMovieKinematicsLoadReading.prepare({
      ...given,
      schedule: {
        ...given.schedule,
        phases: given.schedule.phases.map((phase) => ({
          ...phase,
          get relations(): Int32Array {
            ++phaseReads;
            return phase.relations;
          },
        })),
      },
    });
    const timestamps: readonly number[] = [0.9, 0.1, 0.5, 0.5, 0.25, 0.75, 1.1, 1.5, 1.9];
    for (const second of timestamps) {
      const actual = reader.read(second, "right");
      const expected = AutoMovieKinematicsLoadReading.read({
        ...given,
        second,
        side: "right",
      });
      assert.deepEqual(actual, expected);
    }
    assert.equal(phaseReads, 1, "prepare the active phase once and skip the inactive phase");
  });

  test("stationary phase loads reuse the prepared weight and keep each side and returned vector independent", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    let reads: number = 0;
    const staging = {
      ...given.staging,
      bodies: given.staging.bodies.map((body) => ({
        ...body,
        rig: {
          ...body.rig,
          rig: {
            ...body.rig.rig,
            links: body.rig.rig.links.map((link) => ({
              ...link,
              get mass() {
                ++reads;
                return link.mass;
              },
            })),
          },
        },
      })),
    };
    const reader = AutoMovieKinematicsLoadReading.prepare({ ...given, staging });
    assert.equal(reads, 0);
    assert.deepEqual(
      reader.read(0.9, "right"),
      AutoMovieKinematicsLoadReading.read({ ...given, second: 0.9, side: "right" }),
    );
    const prepared: number = reads;
    assert.ok(prepared > 0);
    for (const second of [0.9, 0.1, 0.5, 0.5, 0.25, 0.75, 1.1, 1.5, 1.9, 0, 1, 2])
      for (const side of ["left", "right"] as const)
        assert.deepEqual(reader.read(second, side),
          AutoMovieKinematicsLoadReading.read({ ...given, second, side }));
    const [a] = reader.read(0.5, "right");
    const [b] = reader.read(0.5, "right");
    assert.ok(a?.type === "loaded" && b?.type === "loaded");
    assert.notEqual(a.force, b.force);
    assert.notEqual(a.point, b.point);
    assert.notEqual(a.moment, b.moment);
    assert.equal(reads, prepared);
    const impact = {
      ...given.motion,
      events: given.motion.events.map((event, index) => index === 0
        ? { ...event, kind: "impact" as const } : event),
    };
    const dynamic = AutoMovieKinematicsLoadReading.prepare({ ...given, staging, motion: impact });
    const before: number = reads;
    assert.deepEqual(dynamic.read(0.5, "right"),
      AutoMovieKinematicsLoadReading.read({ ...given, motion: impact, second: 0.5, side: "right" }));
    assert.ok(reads > before);
    // Restoring original motion matches initial prepared and single-shot reads bit-for-bit.
    const restored = AutoMovieKinematicsLoadReading.prepare(given);
    assert.deepEqual(restored.read(0.5, "right"), reader.read(0.5, "right"));
    assert.deepEqual(AutoMovieKinematicsLoadReading.read({ ...given, second: 0.5, side: "right" }), reader.read(0.5, "right"));
  });
});
