import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { layWays } from "../way-playing/layWays";
import type { IMassGroup } from "./IMassGroup";
import { findLed } from "./findLed";
import { findMassGroups } from "./findMassGroups";
import { inertiaOfMasses } from "./inertiaOfMasses";
import { joinMasses } from "./joinMasses";
import { ledInStep } from "./ledInStep";
import { massAt } from "./massAt";
import { weighPhase } from "./weighPhase";

/** From the sole of a stand to its deck, metres. */
const HEIGHT = 0.7;

test("centre-only mass requests skip both momentum products on reversed groups", () => {
  for (const n of [8, 16]) {
    const passes = bindPasses();
    const rig = createBlockRig({ id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const { staging } = valueOf(readDeclaration({
      passes, rig: () => assert.fail("All rigs are inline."),
      staging: {
        ...TRIAL_SETTING, id: "loads", end: atMoment("end"),
        bodies: Array.from({ length: n }, (_, i) => placeBody("load" + i, rig)),
        statements: [momentAt("end", 1)],
      },
    }));
    const bodies = staging.bodies.map((_, body) => ({
      body, root: { ...TRIAL_ORIGIN, position: { x: body, y: 0, z: 0 } },
      values: new Float64Array(0), rates: null,
      velocity: { linear: { x: body % 2 ? 1 : -1, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
    })).reverse();
    let reads = 0;
    const pose = { bodies: new Proxy(bodies, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    }) };
    let products = 0;
    let sweeps = 0;
    let columns = 0;
    const probe: Pick<IPasses, "sweepTree"> = {
      sweepTree(props) {
        ++sweeps;
        const result = passes.sweepTree(props);
        if (!result.success) return result;
        if (result.value.action) {
          const action = new Proxy(result.value.action, {
            get(target, key) {
              if (key === "velocity" || key === "turning") ++products;
              return Reflect.get(target, key, target);
            },
          });
          return { ...result, value: { ...result.value, action } };
        }
        if (!result.value.mass) return result;
        columns += result.value.mass.derivative.length + result.value.mass.turning.length;
        const mass = new Proxy(result.value.mass, {
          get(target, key) {
            if (key === "derivative" || key === "turning") ++products;
            return Reflect.get(target, key, target);
          },
        });
        return { ...result, value: { ...result.value, mass } };
      },
    };
    const order = bodies.map(({ body }) => body).reverse();
    const centre = valueOf(massAt(probe, staging, pose, order, "centre"));
    assert.deepEqual(centre, { mass: 2 * n, centre: { x: (n - 1) / 2, y: 0, z: 0 } });
    assert.equal(products, 0);
    assert.equal(sweeps, n);
    assert.ok(reads <= n, String(reads));
    const full = valueOf(massAt(probe, staging, pose, order));
    assert.deepEqual(full.centre, centre.centre);
    assert.equal(full.velocity.x, 0);
    assert.ok(products >= 2 * n);
    assert.equal(sweeps, 2 * n);
    assert.equal(columns, 0);
    const complete = order.map((body) => valueOf(probe.sweepTree({
      rig: staging.bodies[body]!.rig, pose: bodies[n - 1 - body]!, want: { mass: true },
    })).mass!);
    assert.deepEqual(full, joinMasses(complete, [...bodies].reverse()));
    assert.equal(columns, 36 * n);
  }
});

/** A trunk on one hinged foot, with a deck on which another one can stand. */
const createStandRig = (id: string, mass: number): IAutoMovieRig => {
  const bar = (name: string, from: number, to: number, weight: number) =>
    createBarLink({
      id: name, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass: weight, centre: 0.5, gyration: 0.3,
    });
  const patch = [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }];
  return {
    type: "rig", id,
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, 0.6, 0.9 * mass), bar("foot", -0.1, 0, 0.1 * mass)],
    joints: [{
      id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
    }],
    sites: [
      {
        id: "deck", material: "surface", surface: { type: "patch", outline: patch },
        on: { type: "link", id: "trunk", frame: { position: { x: 0, y: 0.6, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
      },
      {
        id: "sole", material: "surface", surface: { type: "patch", outline: patch },
        on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("x", 180) } },
      },
      {
        id: "side", material: "surface", surface: { type: "point" },
        on: { type: "link", id: "trunk", frame: { position: { x: 0, y: 0.3, z: 0.05 }, rotation: turnBy("x", 90) } },
      },
    ],
  };
};

/**
 * Stands on top of each other. Each one leads the one above it, so it is worked on first.
 *
 * @param leans Whether the second one also touches a post that is held from outside.
 */
const stack = (masses: readonly number[], leans: boolean): IAutoMovieStaging => {
  const during = spanOf(atMoment("begin"));
  const rootOf = (floor: number): number => 0.1 + HEIGHT * floor;
  return {
    ...TRIAL_SETTING, id: "stack", end: atMoment("end"),
    bodies: [
      placeGround(),
      ...masses.map((mass, floor) =>
        placeBody(`stand${floor}`, createStandRig(`stand${floor}`, mass), {
          place: { position: { x: 0, y: rootOf(floor), z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        }),
      ),
      placeBody("post", createBlockRig({
        id: "post", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null,
        sites: [{ id: "face", frame: { position: { x: 0, y: 0, z: -0.1 }, rotation: turnBy("x", -90) } }],
      }), { place: { position: { x: 0, y: rootOf(1) + 0.3, z: 0.15 }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      meetAt("stands0", during, onBody("ground", "floor"), onBody("stand0", "sole")),
      ...masses.slice(1).map((_, floor) =>
        meetAt(`stands${floor + 1}`, during, onBody(`stand${floor}`, "deck"), onBody(`stand${floor + 1}`, "sole"), { lead: 1 }),
      ),
      ...(leans
        ? [meetAt("leans", during, onBody("post", "face"), onBody("stand1", "side"), { hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } })]
        : []),
    ],
  };
};

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

test("editing either a stack or its neighbour reuses the other through undo and playback", () => {
  const scene = (upper: number, other: number, leans = true): IAutoMovieStaging => {
    const group = stack([30, upper], leans);
    return {
      ...group,
      bodies: [
        ...group.bodies,
        placeBody("other", createStandRig("other", other), {
          place: { ...TRIAL_ORIGIN, position: { x: 1, y: 0.1, z: 0 } },
        }),
      ],
      statements: [
        ...group.statements,
        meetAt("beside", spanOf(atMoment("begin")),
          offsetFrom(onBody("ground", "floor"), { x: 1, y: 0, z: 0 }), onBody("other", "sole")),
      ],
    };
  };
  const play = (staging: IAutoMovieStaging, before: AutoMovieKinematicsStagingPlaying.IPlayed | null) => {
    const base = bindPasses();
    const moves: string[] = [];
    const supports: number[] = [];
    const passes: IPasses = {
      ...base,
      moveMass: (unit, props) => {
        moves.push(unit);
        return base.moveMass(unit, props);
      },
      measureSupport: (props) => {
        supports.push(props.mass);
        return base.measureSupport(props);
      },
    };
    const result = AutoMovieKinematicsStagingPlaying.play({
      staging, before, passes, continues: null, rig: () => assert.fail("Inline rigs only"),
    });
    const played = valueOf(result);
    const report = AutoMovieKinematicsStagingPlaying.report(passes, played);
    const calls = [moves.length, supports.length];
    const reader = valueOf(AutoMovieKinematicsMotionPlaying.prepare({ motion: played.motion }));
    const samples = [1, 0.5, 0, 0.5].map((second) => reader.read({ second, rates: true }));
    assert.deepEqual([moves.length, supports.length], calls);
    return {
      played, moves, supports,
      answer: { motion: played.motion, findings: played.findings, warnings: result.warnings, report, samples },
    };
  };
  const original = scene(50, 20);
  const first = play(original, null);
  assert.ok(first.answer.report.findings.length > 0);
  assert.ok(first.moves.some((unit) => unit.includes("/stand0+stand1/")));
  assert.ok(first.moves.some((unit) => unit.includes("/other/")));
  assert.deepEqual([...new Set(first.supports)].sort((a, b) => a - b), [20, 50]);
  // Change the carried load, release the side contact or edit the neighbour alone.
  for (const [edited, stackChanges] of [
    [scene(60, 20), true], [scene(50, 20, false), true], [scene(50, 22), false],
  ] as const) {
    const changed = play(edited, first.played);
    const restored = play(original, changed.played);
    const fresh = play(edited, null);
    assert.deepEqual(changed.answer, fresh.answer);
    assert.deepEqual(restored.answer, first.answer);
    const moved = (unit: string) => unit.includes("/other/") !== stackChanges;
    const weighed = (mass: number) => stackChanges ? mass !== 20 : mass === 22 || mass === 20;
    assert.deepEqual(changed.moves, fresh.moves.filter(moved));
    assert.deepEqual(restored.moves, first.moves.filter(moved));
    assert.deepEqual(changed.supports, fresh.supports.filter(weighed));
    assert.deepEqual(restored.supports, first.supports.filter(weighed));
    assert.ok(changed.moves.length && changed.supports.length);
  }
});

/** What the step that moves a body finds, with the names of the bodies in place of numbers. */
const inspect = (staging: IAutoMovieStaging, name: string) => {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const idOf = (body: number): string => timed.staging.bodies[body]!.id;
  const step: number = [...timed.steps.keys()].find((one) => ledInStep(timed, one).some(({ body }) => idOf(body) === name))!;
  const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
  const { groups, holds } = valueOf(
    findMassGroups(timed, pieces, step, ledInStep(timed, step).map(({ body, interval }) => ({ body, interval, isLed: true }))),
  );
  return {
    holds: holds.map(({ a, b }) => [a, b]),
    groups: groups.map((group: IMassGroup) => {
      const [first] = group.phases;
      return {
        body: idOf(group.body),
        isLed: group.isLed,
        isAhead: group.isAhead,
        contacts: first!.contacts.length,
        burdens: first!.burdens.map(({ bodies }) => bodies.map(idOf)),
        // The upward number of a force that does not change.
        forces: valueOf(weighPhase(timed, pieces, group, 0)).applied.map(({ force }) => force.coefficients[4]!),
      };
    }),
  };
};

describe("What lies on a mass that a step moves", (): void => {
  test("a request with no representable midpoint still owns its positive interval", () => {
    const passes = bindPasses();
    const staging = stack([30], false);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Inline rigs only"); } }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    const step = timed.steps.findIndex((_, index) => ledInStep(timed, index).some(({ body }) => body === 1));
    const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    for (const length of [Number.EPSILON / 2, Number.EPSILON]) {
      const interval = { start: 0.5, end: 0.5 + length };
      const { groups } = valueOf(findMassGroups(timed, pieces, step, [{ body: 1, isLed: true, interval }]));
      assert.deepEqual(groups[0]!.phases.map((one) => one.interval), [interval]);
    }
  });
  test("the weight of a body that a later step moves is borne, with all that stands on it", (): void => {
    for (const masses of [[30, 50], [1000, 70, 5]]) {
      const { groups, holds } = inspect(stack(masses, false), "stand0");
      const above: readonly number[] = masses.slice(1);
      assert.deepEqual(holds, []);
      assert.deepEqual(groups.map(({ body, contacts, burdens }) => ({ body, contacts, burdens })), [
        { body: "stand0", contacts: 1, burdens: [above.map((_, floor) => `stand${floor + 1}`)] },
      ]);
      near(groups[0]!.forces[0]!, -9.80665 * above.reduce((sum, mass) => sum + mass, 0), 1e-6, "The weight above");
    }
  });

  test("the step of the upper body stands on the lower one, which has borne it already", (): void => {
    const { groups, holds } = inspect(stack([30, 50], false), "stand1");
    assert.deepEqual(holds, []);
    assert.deepEqual(groups, [{ body: "stand1", isLed: true, isAhead: false, contacts: 1, burdens: [], forces: [] }]);
  });

  test("one that also leans on something else shares its weight by an unknown force", (): void => {
    const { groups, holds } = inspect(stack([30, 50], true), "stand0");
    assert.deepEqual(holds, [[0, 1]]);
    assert.deepEqual(groups, [
      { body: "stand0", isLed: true, isAhead: false, contacts: 1, burdens: [], forces: [] },
      { body: "stand1", isLed: false, isAhead: true, contacts: 1, burdens: [], forces: [] },
    ]);
  });

  test("changing the leader inside one phase splits only the affected support", () => {
    const passes = bindPasses();
    const staging = stack([30, 50], true);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => assert.fail("Inline rigs only") }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    const led = findLed(timed);
    const step = timed.steps.findIndex((_, index) => ledInStep(timed, index, led).some(({ body }) => body === 1));
    const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    const ask = [{ body: 1, isLed: true, interval: { start: 0, end: 1 }, until: 0.5 }];
    const run = (end: number) => valueOf(findMassGroups(timed, pieces, step, ask, undefined,
      led.map((one) => one.body === 2 ? { body: 2, interval: { start: 0, end } } : one)));
    const whole = run(1);
    const cut = run(0.5);
    assert.deepEqual(cut.groups.map(({ body, isAhead }) => [body, isAhead]), [[1, false], [2, true], [2, false]]);
    assert.deepEqual(cut.holds.map(({ a, b, interval }) => [a, b, interval.start, interval.end]),
      [[0, 1, 0, 0.5], [0, 2, 0.5, 1]]);
    assert.deepEqual(run(1), whole);
  });

  test.each([8, 16])("index %i leaders once for reversed support queries and changing spans", (size) => {
    const passes = bindPasses();
    const staging = stack(Array.from({ length: size }, () => 10), false);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => assert.fail("Inline rigs only") }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    const led = findLed(timed);
    const step = timed.steps.findIndex((_, index) => ledInStep(timed, index, led).some(({ body }) => body === 1));
    const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    const asked = [{ body: 1, isLed: true, interval: { start: 0, end: 1 }, until: 0.5 }];
    const expected = valueOf(findMassGroups(timed, pieces, step, asked));
    let reads = 0;
    let steps = 0;
    const counted = [...led].reverse().map(({ body, interval }) => ({
      get body() { ++reads; return body; }, interval,
    }));
    const observed = valueOf(findMassGroups({
      ...timed, steps: timed.steps.map((one) => ({
        ...one, get stretches() { ++steps; return one.stretches; },
      })),
    }, pieces, step, asked, undefined, counted));
    assert.deepEqual(observed, expected);
    assert.deepEqual(observed.groups[0]!.phases.map((one) => one.burdens[0]!.bodies),
      [0, 1].map(() => Array.from({ length: size - 1 }, (_, i) => i + 2)));
    assert.ok(reads <= led.length, String(reads));
    assert.ok(steps <= timed.steps.length, String(steps));
  });

  test.each([8, 16])("keep load paths without rereading every relation for each of %i leaders", (size) => {
    const passes = bindPasses();
    const staging = stack(Array.from({ length: size }, () => 10), false);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => assert.fail("Inline rigs only") }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    const step = timed.steps.findIndex((_, index) => ledInStep(timed, index).some(({ body }) => body === 1));
    const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    let visits = 0;
    const phases = timed.schedule.phases.map((phase) => ({
      ...phase, relations: new Proxy(phase.relations, {
        get(target, key) {
          if (key === Symbol.iterator) return function* () {
            for (const relation of target) { ++visits; yield relation; }
          };
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
    }));
    const { groups, holds } = valueOf(findMassGroups({ ...timed, schedule: { ...timed.schedule, phases } },
      pieces, step, [{ body: 1, isLed: true, interval: { start: 0, end: 1 } }]));
    assert.deepEqual(holds, []);
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0]!.phases[0]!.burdens.map(({ bodies }) => [...bodies]),
      [Array.from({ length: size - 1 }, (_, i) => i + 2)]);
    assert.ok(visits <= size * 3, String(visits));
  });

  test("indexes holders by phase and sweeps cuts linearly across many phases", (): void => {
    const passes = bindPasses();
    const staging = stack([30, 50], false);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Inline rigs only"); } }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    const step = timed.steps.findIndex((_, index) => ledInStep(timed, index).some(({ body }) => body === 1));
    const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    const phaseCount = 48;
    const basePhase = timed.schedule.phases[0]!;
    const phases = Array.from({ length: phaseCount }, (_, i) => ({
      ...basePhase,
      interval: { start: i / phaseCount, end: (i + 1) / phaseCount },
    }));
    const holdersList = Array.from({ length: phaseCount }, (_, phase) => ({
      body: 2,
      phase,
      holder: 1,
      relations: new Int32Array(0),
    }));
    let holderReads = 0;
    const holders = new Proxy(holdersList, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++holderReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const manyTimed: ITimed = {
      ...timed,
      holders,
      schedule: { ...timed.schedule, phases },
    };
    const asked = Array.from({ length: 24 }, (_, i) => ({
      body: 1,
      isLed: true,
      interval: { start: i / 24, end: (i + 1) / 24 },
    }));
    const { groups, holds } = valueOf(findMassGroups(manyTimed, pieces, step, asked));
    assert.equal(groups.length, asked.length);
    assert.deepEqual(holds, []);
    // findLed, simulatedIn, and the single holdersByPhase pass each scan holders once (3 * H = 144),
    // instead of rescanning all holders inside every phase/node (O(P * H) > 2000).
    assert.equal(holderReads, 3 * holdersList.length);
  });

  test("the momentum of bodies whose joints stand reads six root columns whatever the number of joints (#8143)", (): void => {
    const measureInertiaReads = (jointCount: number) => {
      const chainRig: IAutoMovieRig = {
        ...drawChain(
          `chain-${jointCount}`,
          Array.from({ length: jointCount }, () => ({
            length: 0.1,
            solids: [{
              kind: "box" as const,
              id: "seg",
              material: "steel",
              halfExtents: { x: 0.02, y: 0.05, z: 0.02 },
              transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
            }],
          })),
        ),
        links: [
          { id: "base", mass: null, solids: [] },
          ...Array.from({ length: jointCount }, (_, idx) =>
            createBarLink({
              id: `link-${idx + 1}`,
              from: { x: 0, y: 0, z: 0 },
              to: { x: 0, y: 0.1, z: 0 },
              radius: 0.02,
              material: "steel",
              mass: 1,
              centre: 0.5,
              gyration: 0.3,
            }),
          ),
        ],
      };
      const passes = bindPasses();
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        id: `inertia-u${jointCount}`,
        end: atMoment("end"),
        bodies: [
          placeBody("a", chainRig, { place: { position: { x: -0.3, y: 0.5, z: 0.1 }, rotation: turnBy("y", 90) } }),
          placeBody("b", chainRig, { place: { position: { x: 0.4, y: 0.5, z: -0.2 }, rotation: turnBy("z", 45) } }),
        ],
        statements: [momentAt("begin", 0), momentAt("end", 1)],
      };
      const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("inline"); } }));
      const bodies: readonly IAutoMovieResolvedPose.IBody[] = declared.staging.bodies.map((b, index) => ({
        body: index,
        root: b.start!.place,
        values: Float64Array.from(b.rig.coordinates, ({ rest }, i) => rest + (i % 2 === 0 ? 5 : -5)),
        velocity: { linear: { x: index === 0 ? 0.4 : -0.4, y: 0, z: 0.2 }, angular: { x: 0, y: index === 0 ? 30 : -30, z: 0 } },
        rates: Float64Array.from(b.rig.coordinates, (_, i) => (index === 0 ? 1 : -1) * (i + 1)),
      }));
      const swept = bodies.map((pose, index) => valueOf(passes.sweepTree({
        rig: declared.staging.bodies[index]!.rig,
        pose,
        want: { mass: true },
      })).mass!);

      let reads = 0;
      const counted = swept.map((m) => {
        const watch = (array: Float64Array) => new Proxy(array, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
            return Reflect.get(target, prop, target);
          },
        });
        return { ...m, derivative: watch(m.derivative), turning: watch(m.turning) };
      });
      const readsOf = (act: () => unknown): number => {
        reads = 0;
        act();
        return reads;
      };
      // Six numbers of the turn of each root are the whole inertia of its body.
      const inertia = inertiaOfMasses(swept, bodies, 0);
      const inertiaReads = readsOf(() => assert.deepEqual(inertiaOfMasses(counted, bodies, 0), inertia));
      assert.equal(inertiaReads, 6 * bodies.length);

      // By the whole momentum maps: all bodies turn as one by 1 rad/s about an axis of the first root.
      const [{ root }] = bodies as readonly [IAutoMovieResolvedPose.IBody];
      const { cross, scale, subtract } = AutoMovieGeometryVector3;
      const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
      for (const [axis, [x, y, z]] of [
        [{ x: 1, y: 0, z: 0 }, [0, 5, 4]], [{ x: 0, y: 1, z: 0 }, [5, 1, 3]], [{ x: 0, y: 0, z: 1 }, [4, 3, 2]],
      ] as const) {
        const spin = rotateVector(root.rotation, axis);
        const { turning } = joinMasses(swept, bodies.map((one) => ({
          velocity: { linear: cross(spin, subtract(one.root.position, root.position)), angular: scale(spin, 180 / Math.PI) }, rates: null,
        })));
        const column = rotateVector(inverse(root.rotation), turning);
        for (const [found, expected] of [[inertia[x], column.x], [inertia[y], column.y], [inertia[z], column.z]] as const)
          near(found!, expected, 1e-12, `inertia about ${JSON.stringify(axis)}`);
      }

      // A stiff thing has the same inertia whatever its joints would move.
      const width = 6 + jointCount;
      const other = (array: Float64Array) => array.map((one, at) => (at % width < 6 ? one : one + 1));
      const elsewhere = swept.map((m) => ({ ...m, derivative: other(m.derivative), turning: other(m.turning) }));
      assert.deepEqual(inertiaOfMasses(elsewhere, bodies, 0), inertia);

      // Rates of 0 say the same as none. They take every column, which is the control of the count.
      const withRates = (factor: number) =>
        bodies.map(({ velocity, rates }) => ({ velocity, rates: rates!.map((rate) => factor * rate) }));
      const standing = bodies.map(({ velocity }) => ({ velocity, rates: null }));
      const still = joinMasses(swept, standing);
      const rootReads = readsOf(() => assert.deepEqual(joinMasses(counted, standing), still));
      const wholeReads = readsOf(() => assert.deepEqual(joinMasses(counted, withRates(0)), still));
      assert.ok(rootReads <= 2 * 3 * 6 * bodies.length, String(rootReads));
      assert.ok(wholeReads > 2 * 3 * 6 * bodies.length, String(wholeReads));

      // Speeds add up, so opposite joint rates cancel around the movement of the roots.
      const [ahead, back] = [joinMasses(swept, bodies), joinMasses(swept, withRates(-1))];
      near(ahead.mass, 2 * jointCount, 1e-12, "joined mass");
      assert.deepEqual([ahead.mass, ahead.centre], [still.mass, still.centre]);
      for (const axis of ["x", "y", "z"] as const) {
        near((ahead.velocity[axis] + back.velocity[axis]) / 2, still.velocity[axis], 1e-12, `joined velocity.${axis}`);
        near((ahead.turning[axis] + back.turning[axis]) / 2, still.turning[axis], 1e-12, `joined turning.${axis}`);
      }
      assert.ok(Math.abs(ahead.velocity.x - still.velocity.x) > 1e-6, "The joint rates move the common centre");

      // Zero-mass control: zero total mass preserves finite joined centre and zero inertia.
      const zeroMasses = swept.map((m) => ({
        ...m,
        mass: 0,
        turning: new Float64Array(m.turning.length),
      }));
      const zeroInertia = inertiaOfMasses(zeroMasses, bodies, 0);
      for (let i = 0; i < 6; ++i) assert.equal(zeroInertia[i], 0);
      return { inertiaReads, rootReads, wholeReads };
    };
    const u8 = measureInertiaReads(8);
    const u16 = measureInertiaReads(16);
    assert.deepEqual([u16.inertiaReads, u16.rootReads], [u8.inertiaReads, u8.rootReads]);
    assert.ok(u16.wholeReads > u8.wholeReads, "A scan of every column grows with the joints");
  });

  test("StepPlaying.play keeps mass sweep parity across a repeated stack, edit and undo (#8143)", () => {
    // Public AutoMovieKinematicsStepPlaying.play parity with real injected sweepTree.
    const runPublicPlay = (topMass: number) => {
      let sweepCalls = 0;
      const basePasses = bindPasses();
      const countedPasses: IPasses = {
        ...basePasses,
        sweepTree: (asked) => {
          ++sweepCalls;
          return basePasses.sweepTree(asked);
        },
      };
      const staging = stack([30, topMass], false);
      const declared = valueOf(readDeclaration({ passes: countedPasses, staging, rig: () => { throw new Error("inline"); } }));
      const ways = valueOf(layWays({ passes: countedPasses, ...declared }));
      const timed = valueOf(setTimes({
        passes: countedPasses,
        ...declared,
        ways,
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      const played = AutoMovieKinematicsStepPlaying.play(
        timed,
        { durations: [], limits: new Map(), wanted: [], counts: new Map() },
        null,
        null,
      );
      assert.equal(played.type, "played");
      return { sweepCalls, pieces: played.movement.pieces, violations: played.checked.violations };
    };
    const cold = runPublicPlay(50);
    const repeated = runPublicPlay(50);
    const edited = runPublicPlay(80);
    const undone = runPublicPlay(50);
    assert.ok(cold.sweepCalls > 0);
    assert.equal(repeated.sweepCalls, cold.sweepCalls);
    assert.deepEqual(repeated.pieces, cold.pieces);
    assert.deepEqual(repeated.violations, cold.violations);
    assert.deepEqual(undone.pieces, cold.pieces);
    assert.deepEqual(undone.violations, cold.violations);
    assert.ok(AutoMovieGeometryQuaternion.dot(TRIAL_ORIGIN.rotation, TRIAL_ORIGIN.rotation) === 1);
    assert.ok(edited.sweepCalls > 0);
  });
});
