import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerStaging,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsApproachLaying,
  AutoMovieKinematicsBaseChecking,
  AutoMovieKinematicsBaseLaying,
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsPathLaying,
  AutoMovieKinematicsPoseSolve,
  AutoMovieKinematicsReach,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingOpening,
  AutoMovieKinematicsStagingPlaying,
  AutoMovieKinematicsSurfacePreparing,
} from "@automovie/kinematics";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsLooseFollowing,
  AutoMoviePhysicsLooseSimulation,
  AutoMoviePhysicsWaySearch,
  type AutoMoviePhysicsInfluencePreparing,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createJobTrial } from "../job/createJobTrial";
import { TrialExhausted } from "../job/TrialExhausted";
import { createDatabase } from "../records/createDatabase";
import { freezePlain } from "../records/freezePlain";
import { readStaging } from "../staging/readStaging";
import { query } from "../test/query";
import { read } from "../test/read";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";
import { watchStaging } from "../test/watchStaging";
import { borrowSurfaces } from "./borrowSurfaces";
import { measureFlightForces } from "./measureFlightForces";
import { registerPasses } from "./registerPasses";
import { registerSurfaces } from "./registerSurfaces";

const still = { x: 0, y: 0, z: 0, w: 1 };
const origin = { position: { x: 0, y: 0, z: 0 }, rotation: still };

const HINGED: IAutoMovieRig = {
  type: "rig",
  id: "arm",
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    { id: "base", mass: null, solids: [] },
    {
      id: "limb",
      mass: { mass: 2, centre: { x: 0.3, y: 0, z: 0 }, moments: { x: 0.01, y: 0.05, z: 0.05 }, products: { x: 0, y: 0, z: 0 } },
      solids: [{ kind: "box", id: "bar", material: "steel", halfExtents: { x: 0.3, y: 0.04, z: 0.04 }, transform: { position: { x: 0.3, y: 0, z: 0 }, rotation: still } }],
    },
  ],
  joints: [{
    id: "hinge",
    parent: "base",
    child: "limb",
    frame: origin,
    motion: {
      type: "axes",
      axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
    },
  }],
};

/** A link without matter states 0 kilograms. `null` would leave its mass unknown, and the link would stay. */
const EMPTY = { mass: 0, centre: origin.position, moments: origin.position, products: origin.position };

/**
 * The arm, declared at a line, with two links without matter that follow its hinge. Only who names
 * one of them gets it. They stand before the limb, so its number depends on them.
 */
function rigAt(line: number): IAutoMovieRig {
  const turn = (id: string): NonNullable<IAutoMovieRig["joints"]>[number] => ({ ...HINGED.joints![0]!, id: `to-${id}`, child: id });
  return {
    ...HINGED,
    location: { file: "arm.ts", line, column: 1 },
    links: [HINGED.links[0]!, { id: "left", mass: EMPTY, solids: [] }, { id: "right", mass: EMPTY, solids: [] }, HINGED.links[1]!],
    joints: [turn("left"), turn("right"), ...HINGED.joints!],
    couplings: ["left", "right"].map((id) => ({
      type: "table", id: `follows-${id}`, leader: { of: "hinge", axis: "turn" }, follower: { of: `to-${id}`, axis: "turn" },
      rows: [{ leader: -90, follower: -90 }, { leader: 90, follower: 90 }],
    })),
  };
}

/** An arm whose hinge has to stand at an angle after 2 seconds. */
function hingedStaging(angle: number): IAutoMovieStaging {
  return {
    type: "staging",
    id: "arm-stage",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{ id: "arm", rig: HINGED, fixed: true, start: { in: { type: "world" }, place: origin } }],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      {
        type: "goal",
        id: "lift",
        when: { type: "moment", at: { type: "instant", id: "stop" } },
        aim: {
          type: "measure",
          measure: { type: "coordinate", coordinate: { body: "arm", of: "hinge", axis: "turn" } },
          within: { least: angle, most: angle },
        },
      },
    ],
  };
}

const poseOf = (values: Float64Array): IAutoMovieResolvedPose => ({
  bodies: [{ body: 0, root: origin, values, velocity: null, rates: null }],
});

/** What the pose of the arm at its end is solved from, searched from the given values on. */
const poseInput = (staging: IAutoMovieResolvedStaging, near: Float64Array): AutoMovieKinematicsPoseSolve.IProps => ({
  staging,
  part: {
    unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    statements: Int32Array.of(0),
    after: new Int32Array(0),
  },
  second: 2,
  side: "left",
  seconds: Float64Array.of(0, 2, 0, 2),
  near: poseOf(near),
  costs: Float64Array.of(1),
  habits: Int32Array.of(0),
  guess: null,
  kept: [],
  ways: [],
  rolled: [],
  tied: [],
  tracks: [],
  moved: [],
  solids: null,
  bases: null,
  masses: [],
  reach: null,
  rates: null,
  rounds: 20,
});

/** The way of the arm from rest to an angle. */
const approachInput = (angle: number): AutoMovieKinematicsApproachLaying.IProps => ({
  from: poseOf(Float64Array.of(0)),
  over: null,
  start: 0,
  targets: [{
    second: 2,
    pose: poseOf(Float64Array.of(angle)),
    through: [],
    time: { begin: 0, peak: 0.5, share: null, stop: null },
    own: [{ body: 0, coordinate: 0, begin: 0, peak: 0.5, share: null, stop: null }],
    beside: [],
  }],
  unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0), tolerances: Float64Array.of(0.1) }],
  tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
});

/** The passes in a session of their own, with what it tells of each. */
function open(
  onRead?: () => void,
  trial?: ReturnType<typeof createJobTrial> | (() => ReturnType<typeof createJobTrial> | undefined),
) {
  const events: { readonly type: string; readonly name: string }[] = [];
  const db = createDatabase({ observe: ({ type, name }) => void events.push({ type, name }) });
  const records = AutoMovieCompilerRecording.create({ registry: db });
  // Count actual solver reads after the database has detached the input.
  // The original getter would be consumed by the copy itself.
  let original: IAutoMovieResolvedStaging | undefined;
  let observed: IAutoMovieResolvedStaging | undefined;
  const register = registerPasses(!onRead ? records : {
    record: (definition) => records.record({
      ...definition,
      compute: (context, input, before) => {
        if (definition.name !== "stagingCompilation.pose")
          return definition.compute(context, input, before);
        assert.ok(input && typeof input === "object" && "props" in input);
        const props = input.props as AutoMovieKinematicsPoseSolve.IProps;
        if (!observed) {
          original = props.staging;
          observed = {
            ...original,
            bodies: original.bodies.map((body) => ({
              ...body,
              rig: {
                ...body.rig,
                get links() { onRead(); return body.rig.links; },
                rig: {
                  ...body.rig.rig,
                  get joints() { onRead(); return body.rig.rig.joints!; },
                },
              },
            })),
          };
        } else assert.deepEqual(props.staging, original);
        return definition.compute(context, { ...input, props: { ...props, staging: observed } }, before);
      },
    }),
  }, typeof trial === "function" ? trial : trial && (() => trial));
  return {
    ask: <Value>(question: (passes: ReturnType<typeof register>) => Value): Value =>
      read(db, (context: IAutoMovieCompilerQueryContext) => question(register(context))),
    /** How often a pass did something. */
    count: (type: "execute" | "reuse" | "service", pass: string): number =>
      events.filter((one) => one.type === type && one.name === `stagingCompilation.${pass}`).length,
    close: (): void => db.close(),
  };
}

const openStaging = (session: ReturnType<typeof open>, angle: number) => {
  const opened = session.ask((passes) =>
    AutoMovieKinematicsStagingOpening.read({ passes, staging: hingedStaging(angle), rig: () => assert.fail("The rig is inline.") }));
  assert.ok(opened.success);
  return opened.value;
};

describe("The recorded passes of a compilation", (): void => {
  test("only installed admission of entirely uncoupled inline rigs omits the staging name scan", () => {
    const stage: IAutoMovieStaging = hingedStaging(30);
    const arm: IAutoMovieStaging["bodies"][number] = stage.bodies[0]!;
    using names = vi.spyOn(AutoMovieKinematicsRigAdmission, "named");
    type Motion = ReturnType<IAutoMovieCompilerStaging["motion"]>;
    const run = (input: IAutoMovieStaging, expected: number): Motion => {
      using compiler = new AutoMovieCompiler();
      names.mockClear();
      const result: Motion = compiler.staging.motion({ staging: input });
      assert.equal(names.mock.calls.length, expected);
      return result;
    };
    const plain: Motion = run(stage, 0);
    assert.ok(plain.success);
    const mixed: IAutoMovieStaging = {
      ...stage, bodies: [arm, { ...arm, id: "other", rig: rigAt(1) }],
    };
    const missing: IAutoMovieStaging = {
      ...stage, bodies: [arm, { ...arm, id: "other", rig: { type: "reference", target: "rig", id: "absent" } }],
    };
    const coupled: Motion = run(mixed, 1);
    const refused: Motion = run(missing, 1);
    assert.ok(!refused.success && refused.errors.length);
    const play: typeof AutoMovieKinematicsStagingPlaying.play = AutoMovieKinematicsStagingPlaying.play;
    const kept: (readonly string[] | undefined)[] = [];
    using replaced = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play").mockImplementation((input) =>
      play({ ...input, passes: {
        ...input.passes,
        admitRig(unit, props) {
          kept.push(props.keep);
          return input.passes.admitRig(unit, props);
        },
      } }));
    assert.deepEqual(run(stage, 1), plain);
    assert.deepEqual(kept, [["hinge"]]);
    assert.deepEqual(run(mixed, 1), coupled);
    assert.deepEqual(run(missing, 1), refused);
    assert.equal(replaced.mock.calls.length, 3);
  });

  test("a recorded flight charges only the active request on a fresh arc", () => {
    const first = createJobTrial({ attempts: 1 });
    const next = createJobTrial();
    let active = first;
    const session = open(undefined, () => active);
    try {
      const fly = (speed: number) => {
        const input: AutoMoviePhysicsFlight.IProps = {
          body: {
            body: 0, mass: 1, solids: [],
            shape: [{
              second: 0, centre: origin.position, inner: origin.position,
              inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
            }],
          },
          gravity: { x: 0, y: -9.81, z: 0 }, outside: null, interval: { start: 0, end: 1 / 60 },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          start: { place: origin.position, attitude: still, velocity: { x: speed, y: 0, z: 0 }, turning: origin.position },
          wishes: [], solids: [],
        };
        const answer = session.ask((passes) => passes.fly("arc", input));
        assert.ok(answer.success);
        assert.deepEqual(answer, AutoMoviePhysicsFlight.fly(input));
      };
      fly(1);
      const spent = first.usage();
      // One aim and one walk, with a single free step.
      assert.deepEqual([spent.spent.attempts, spent.spent.operations, spent.allocated, spent.exceeded],
        [2, 1, 0, "attempts"]);
      active = next;
      const unused = next.usage();
      fly(1);
      assert.deepEqual(next.usage(), unused);
      fly(2);
      assert.equal(next.usage().spent.attempts, 2);
      assert.equal(next.usage().spent.operations, 1);
      assert.deepEqual(first.usage(), spent);
      assert.deepEqual([session.count("execute", "flight"), session.count("reuse", "flight")], [2, 1]);
    } finally {
      session.close();
    }
  });

  test.each([1, 2])("a free loose root charges each of %i steps and reuses the recorded run", (steps) => {
    const rig = AutoMovieKinematicsRigAdmission.admit({ rig: createBlockRig({
      id: "block", half: { x: 0.5, y: 0.5, z: 0.5 }, mass: 1, sites: [],
    }) });
    assert.ok(rig.success);
    const input: AutoMoviePhysicsLooseSimulation.IProps = {
      bodies: [{ body: 0, rig: rig.value, loose: [], pieces: null, shape: [{
        second: 0, centre: origin.position, inner: origin.position,
        inertia: Float64Array.of(1 / 6, 1 / 6, 1 / 6, 0, 0, 0),
      }] }],
      interval: { start: 0, end: steps / 60 }, gravity: { x: 0, y: -9.81, z: 0 }, most: 1e8,
      start: [{
        part: { body: 0, link: null, loose: null },
        places: Float64Array.of(0, 0, 0, 0, 0, 0, 1), speeds: Float64Array.of(1, 0, 0, 0, 0, 0),
        memory: new Float64Array(0), rest: null,
      }],
      tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
      led: [], holds: [], changes: [], laws: [], contacts: [],
    };
    const bytes = 13 * Float64Array.BYTES_PER_ELEMENT;
    const trial = createJobTrial({ live: bytes - 1 });
    const session = open(undefined, trial);
    try {
      const run = () => session.ask((passes) => passes.simulateLoose("block", structuredClone(input)));
      const actual = run();
      assert.ok(actual.success);
      assert.deepEqual(actual, AutoMoviePhysicsLooseSimulation.simulate(input));
      const usage = trial.usage();
      // Flight reserves 13 doubles per step. Root scratch, one sample write per
      // sample, fitting scratch and coefficients are held together by the
      // loose workspace: 37 + 21 + 28 doubles plus 14 per s + 1 samples.
      const peak = (37 + 21 + 28 + 14 * (steps + 1)) * Float64Array.BYTES_PER_ELEMENT;
      const fittingOperations = (steps + 1) + 1 + (steps - 1) + 2;
      assert.equal(usage.allocated - peak, steps * bytes);
      assert.equal(usage.spent.operations - fittingOperations, steps);
      assert.deepEqual([usage.spent.operations, usage.allocated, usage.peak.live, usage.live, usage.exceeded],
        [fittingOperations + steps, peak + steps * bytes, peak, 0, "live"]);
      assert.deepEqual(run(), actual);
      assert.deepEqual(trial.usage(), usage);
      assert.deepEqual([session.count("execute", "loose"), session.count("reuse", "loose")], [1, 1]);
    } finally {
      session.close();
    }
  });

  test.each([[1, "bytes"], [1 / 60, "bytes"], [1, "operations"], [1 / 60, "operations"],
    [1 / 60, "storage"], [1, "reuse"], [1 / 60, "reuse"]] as const)("lag charges its own point scratch once across trials for %s seconds (%s)", (end, check) => {
    const rig = AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "line", materials: [{ id: "rope" }], links: [{ id: "root", mass: null, solids: [] }],
      loose: [{
        type: "cord", id: "tail", closed: false, radius: 0.004, density: 0.1, stretch: null,
        bend: 0, twist: 0, material: "rope", fixed: [{ link: "root", points: Uint32Array.of(0) }],
        rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0),
      }],
    } });
    assert.ok(rig.success);
    const interval = { start: 0, end };
    const input: AutoMoviePhysicsLooseFollowing.IProps = {
      bodies: [{ body: 0, rig: rig.value, loose: [0], pieces: {
        body: 0, interval, holder: -1, coordinates: [], still: new Float64Array(0),
        place: { kind: "place", width: 3, times: Float64Array.of(0, 1),
          coefficients: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 1),
          coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
      } }],
      gravity: { x: 0, y: -9.81, z: 0 }, interval, start: "settled", led: [], contacts: [], laws: [], changes: [],
      tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
    };
    const first = createJobTrial();
    const acquired: number[] = [];
    const released: number[] = [];
    const operations: number[] = [];
    let active: ReturnType<typeof createJobTrial> = {
      ...first,
      debit(resource, count = 1) {
        if (resource === "operations") operations.push(count);
        return first.debit(resource, count);
      },
      reserve(size, kind) {
        const release = first.reserve(size, kind);
        const index = acquired.push(size) - 1;
        return () => {
          released.push(index);
          release();
        };
      },
    };
    const session = open(undefined, () => active);
    try {
      const readLag = () => session.ask((passes) => passes.followLoose("line", input));
      const actual = readLag();
      assert.ok(actual.success);
      assert.deepEqual(actual, AutoMoviePhysicsLooseFollowing.follow(input));
      const before = first.usage();
      // The carrier frame, its values and rates overlap seven error rows for three points.
      const bytes = (18 + 14 + 7 * 3) * Float64Array.BYTES_PER_ELEMENT;
      assert.deepEqual([...released].sort((a, b) => a - b), acquired.map((_, i) => i));
      assert.equal(before.live, 0);
      if (check === "bytes") {
        assert.deepEqual(acquired, [32 * Float64Array.BYTES_PER_ELEMENT, 21 * Float64Array.BYTES_PER_ELEMENT]);
        assert.deepEqual(released, [1, 0]);
        assert.equal(acquired.reduce((sum, size) => sum + size, 0), bytes, JSON.stringify({ acquired, released, before }));
        assert.deepEqual([before.allocated, before.peak.live, before.live], [bytes, bytes, 0]);
        return;
      }
      if (check === "storage") {
        // One comparison and three updates of both free points. Storage reads
        // both carrier endpoints and fits all three points, including the tie.
        assert.deepEqual(operations.slice(0, 7), [1, 1, 2, 1, 2, 1, 2]);
        assert.deepEqual(operations.slice(7), [2, 1, 1, 1]);
        assert.equal(actual.value.loose[0]!.length, 1);
        assert.equal(actual.value.loose[0]![0]!.places.length, 9);
        assert.equal(before.spent.operations, 1 + 3 * (1 + 2) + 2 + 3);
        return;
      }
      if (check === "operations") {
        assert.ok(before.spent.operations > 0);
        if (end === 1 / 60) {
          const stepping = 1 + 3 * (1 + 2);
          const storage = 2 + 3;
          assert.equal(operations.slice(0, 7).reduce((sum, cost) => sum + cost, 0), stepping);
          assert.equal(operations.slice(7).reduce((sum, cost) => sum + cost, 0), storage);
          assert.equal(before.spent.operations, stepping + storage);
        }
        return;
      }
      active = createJobTrial();
      const empty = active.usage();
      assert.deepEqual(readLag(), actual);
      assert.deepEqual(active.usage(), empty);
      assert.deepEqual(first.usage(), before);
      assert.deepEqual([session.count("execute", "lag"), session.count("reuse", "lag")], [1, 1]);
    } finally {
      session.close();
    }
  });

  test("a detour charges candidate searches only when the declared way misses", () => {
    const ball = { id: "ball", kind: "sphere" as const, material: "wood", radius: 0.1, transform: origin };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [0, 1].map(() => ({ parent: -1, line: null, solids: [ball] })),
    });
    assert.ok(prepared.success);
    const seconds = Array.from({ length: 21 }, (_, index) => index / 20);
    for (const blocked of [false, true]) {
      const trial = createJobTrial({ attempts: 0 });
      const session = open(undefined, trial);
      let poses = 0;
      const input: AutoMoviePhysicsWaySearch.IProps = {
        bodies: prepared.value, seconds, freedoms: [{ cost: 1 }], slack: 0.001,
        stages: [{ until: Infinity, pairs: [{ type: "apart", a: 0, b: 1, gap: 0.05 }] }],
        pose(second, departure, out) {
          ++poses;
          out.set([second, departure[0]!, 0, 0, 0, 0, 1, 0.5, blocked ? 0 : 1, 0, 0, 0, 0, 1]);
          return true;
        },
        lean(_second, _departure, link, _point, out) {
          out.fill(0);
          if (link === 0) out[1] = 1;
        },
        hold() {},
      };
      try {
        const actual = session.ask((passes) => passes.findWay(input));
        const calls = poses;
        assert.ok(actual.success);
        assert.deepEqual(actual, AutoMoviePhysicsWaySearch.find(input));
        assert.equal(poses, 2 * calls);
        assert.equal(actual.value.left, null);
        assert.equal(actual.value.departures.length > 0, blocked);
        const { spent, exceeded } = trial.usage();
        assert.equal(exceeded, blocked ? "attempts" : null);
        assert.equal(spent.attempts, (blocked ? 1 : 0) + spent.renewals);
        if (blocked) assert.ok(calls > seconds.length && spent.operations >= calls);
        else {
          assert.equal(calls, seconds.length);
          assert.equal(spent.operations, 2 * calls);
        }
      } finally {
        session.close();
      }
    }
  });

  test.each([1, 4])("a live force and its %i prediction steps share a trial without duplicating samples", (steps) => {
    const trial = createJobTrial({ live: 447 });
    const session = open(undefined, trial);
    let reads = 0;
    let bounds = 0;
    const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
      even: false, jumps: [], pushes: [], limits: [], release: () => outside,
      read(_second, _state, out) { ++reads; out.fill(0); },
      changes: { knots: [], read() {
        ++bounds;
        return { force: { terms: [0, 0, 0], rest: 0 }, moment: { terms: [0, 0, 0], rest: 0 } };
      } },
      varies: { knots: [], read() {
        ++bounds;
        return { force: 0, moment: 0, driving: { force: 0, moment: 0 } };
      } },
    };
    const input: AutoMoviePhysicsFlight.IProps = {
      body: {
        body: 0, mass: 1, solids: [],
        shape: [{
          second: 0, centre: origin.position, inner: origin.position,
          inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        }],
      },
      outside, gravity: origin.position, interval: { start: 0, end: steps / 60 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      start: { place: origin.position, attitude: still, velocity: { x: 1, y: 0, z: 0 }, turning: origin.position },
      wishes: [], solids: [],
    };
    try {
      const actual = session.ask((passes) => passes.fly("moving", input));
      assert.ok(actual.success);
      assert.equal(reads, 2 * steps);
      const usage = trial.usage();
      assert.equal(usage.spent.operations, steps + 7 * reads + bounds);
      assert.equal(usage.spent.attempts, steps + 2);
      assert.equal(usage.spent.traversed, 48 * reads);
      // Two poses, one box and two predictor buffers are live together.
      const peak = (6 + 15 + 9 + 13 + 13) * Float64Array.BYTES_PER_ELEMENT;
      assert.deepEqual([usage.peak.live, usage.allocated, usage.live, usage.exceeded], [peak, steps * peak, 0, "live"]);
      assert.deepEqual(actual, AutoMoviePhysicsFlight.fly(input));
      assert.equal(reads, 4 * steps);
    } finally {
      session.close();
    }
  });

  test("a departure charges only sampled impulses, limits and available bounds", () => {
    const trial = createJobTrial();
    const state = new Float64Array(13);
    const out = new Float64Array(6);
    const pace = { speed: 0, turning: 0, acceleration: 0, twist: 0 };
    const apart = { place: 0, turn: 0, speed: 0, turning: 0 };
    const source: AutoMoviePhysicsInfluencePreparing.IReader = {
      even: false, jumps: [1],
      pushes: [{ statement: 2, second: 1, read(_input, force) { force[0] = this.statement; } }],
      limits: [{
        statement: 3, type: "parts", over(second) { return this.statement - second; },
        bound: { knots: [1], most: () => 3, range: (from, to) => [3 - to, 3 - from] },
      }],
      size: { knots: [], most: () => 4 },
      release: () => source,
      read: () => assert.fail("unsampled"),
    };
    const measured = measureFlightForces(source, trial);
    assert.equal(measured.size!.range, undefined);
    assert.equal(measured.pushes[0]!.varies, undefined);
    assert.equal(measured.changes, undefined);
    assert.equal(trial.usage().spent.operations, 0);
    const limit = measured.limits[0]!;
    assert.equal(limit.over(1, state), 2);
    assert.deepEqual(limit.bound!.range!(1, 2, state, pace, apart), [1, 2]);
    assert.equal(measured.size!.most(1, 2, state, pace), 4);
    measured.pushes[0]!.read(state, out);
    assert.equal(out[0], 2);
    assert.equal(trial.usage().spent.operations, 10);
    assert.equal(trial.usage().spent.traversed, 48);
  });

  test("force and impulse bounds charge each requested proof before dispatch", () => {
    const trial = createJobTrial({ operations: 2 });
    const begin = new Float64Array(13);
    const end = new Float64Array(13);
    const pace = { speed: 1, turning: 0, acceleration: 0, twist: 0 };
    const apart = { place: 1, turn: 0, speed: 0, turning: 0 };
    const way = { place: [1], turn: [0] };
    const size = { force: 2, moment: 0 };
    const variation = { ...size, driving: size };
    const change = { force: { terms: [2], rest: 0 }, moment: { terms: [0], rest: 0 } };
    const source: AutoMoviePhysicsInfluencePreparing.IReader = {
      even: false, jumps: [1], limits: [],
      read: () => assert.fail("unsampled force"),
      release: () => source,
      varies: {
        knots: [1],
        read(from, to, input, speed, separation) {
          assert.equal(this, source.varies);
          assert.deepEqual([from, to], [0, 1]);
          assert.equal(input, begin);
          assert.equal(speed, pace);
          assert.equal(separation, apart);
          assert.equal(trial.usage().spent.operations, 1);
          return variation;
        },
      },
      changes: {
        knots: [1],
        read(from, to, first, last, path) {
          assert.equal(this, source.changes);
          assert.deepEqual([from, to], [0, 0.5]);
          assert.equal(first, begin);
          assert.equal(last, end);
          assert.equal(path, way);
          assert.equal(trial.usage().spent.operations, 2);
          return change;
        },
      },
      pushes: [{
        statement: 2, second: 1,
        read: () => assert.fail("unsampled impulse"),
        varies(input, separation) {
          assert.equal(this, source.pushes[0]);
          assert.equal(input, end);
          assert.equal(separation, apart);
          assert.equal(trial.usage().exceeded, "operations");
          return size;
        },
      }],
    };
    const measured = measureFlightForces(source, trial);
    assert.equal(measured.varies!.knots, source.varies!.knots);
    assert.equal(measured.changes!.knots, source.changes!.knots);
    assert.equal(measured.varies!.read(0, 1, begin, pace, apart), variation);
    assert.equal(measured.changes!.read(0, 0.5, begin, end, way), change);
    assert.equal(measured.pushes[0]!.varies!(end, apart), size);
    assert.equal(trial.usage().spent.operations, 3);
    assert.equal(trial.usage().spent.traversed, 0);
  });

  test("a released force reader charges before each sample, even a failed one", () => {
    const trial = createJobTrial({ traversed: 48 });
    const state = new Float64Array(13);
    const force = new Float64Array(6);
    const after: AutoMoviePhysicsInfluencePreparing.IReader = {
      even: true, limits: [], jumps: [], pushes: [],
      release: () => after,
      read(second, input, out) {
        assert.equal(second, 2);
        assert.equal(input, state);
        assert.equal(out, force);
        assert.equal(trial.usage().spent.operations, 16);
        assert.equal(trial.usage().exceeded, "traversed");
        throw new Error("failed force");
      },
    };
    const first = measureFlightForces({
      ...after,
      read(_second, _state, out) {
        assert.equal(trial.usage().spent.traversed, 48);
        out.fill(1);
      },
      release(statement) {
        assert.equal(statement, 7);
        return after;
      },
    }, trial);
    first.read(1, state, force);
    assert.deepEqual([...force], [1, 1, 1, 1, 1, 1]);
    const next = first.release(7);
    assert.equal(next.release(8), next);
    assert.throws(() => next.read(2, state, force), /failed force/);
    assert.equal(trial.usage().spent.traversed, 96);
    assert.equal(trial.usage().allocated, 0);
  });

  test.each([false, true])("departures with equal reader bounds keep their own force, trajectory and findings (trial %s)", (metered) => {
    const input = (force: number | null, conflict = false): AutoMoviePhysicsFlight.IProps => {
      const outside: AutoMoviePhysicsInfluencePreparing.IReader | null = force === null ? null : {
        even: true, limits: [], jumps: [], pushes: [],
        release: () => outside!,
        read(_second, _state, out) {
          out.fill(0);
          out[0] = force;
        },
      };
      return {
        outside, gravity: origin.position, interval: { start: 0, end: 1 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        body: {
          body: 0, mass: 2, solids: [],
          shape: [{
            second: 0, centre: origin.position, inner: origin.position,
            inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
          }],
        },
        start: { place: origin.position, attitude: still, velocity: null, turning: origin.position },
        wishes: [{
          type: "place", statement: 0, second: 1,
          at: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        }, ...(conflict ? [
          { type: "speed" as const, statement: 1, least: 3, most: 3 },
          { type: "speed" as const, statement: 2, least: 0, most: 0 },
        ] : [])],
        solids: [],
      };
    };
    const trial = createJobTrial();
    const session = open(undefined, metered ? trial : undefined);
    try {
      const ask = (force: number | null, conflict = false) =>
        session.ask((passes) => passes.fly("block/0/leaves", input(force, conflict)));
      const plain = ask(null);
      assert.ok(plain.success);
      for (const force of [4, -4, 4]) {
        const before = trial.usage().spent.traversed;
        const actual = ask(force);
        assert.equal(trial.usage().spent.traversed - before, metered ? 48 : 0);
        assert.deepEqual(actual, AutoMoviePhysicsFlight.fly(input(force)));
        assert.ok(actual.success);
        // A two-kilogram block must cover four metres in one second.
        assert.ok(nclose(actual.value.start.linear.x, 4 - force / 4, 1e-9));
        const halfway = new Float64Array(3);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(actual.value.pieces.place!, 0.5, "right", halfway);
        assert.ok(nclose(halfway[0]!, 2 - force / 16, 1e-9));
      }
      const refused = ask(4, true);
      assert.ok(!refused.success && refused.errors.some(({ kind }) => kind === "conflict"));
      assert.deepEqual(refused, AutoMoviePhysicsFlight.fly(input(4, true)));
      assert.deepEqual(ask(null), plain);
      assert.equal(session.count("service", "flight"), 4);
      assert.equal(session.count("execute", "flight"), 1);
      assert.equal(session.count("reuse", "flight"), 1);
    } finally {
      session.close();
    }
  });

  test.each([[false, false], [true, false], [false, true], [true, true]] as const)(
    "same loose unit distinguishes a released support across edit and undo (trial %s, led %s)", (metered, led) => {
    const rest = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const rig = AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "panel", materials: [{ id: "cloth" }],
      links: [{ id: "root", mass: null, solids: [] }],
      loose: [{
        type: "sheet", id: "sleeve", material: "cloth", fixed: [], damping: 0,
        thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
        rest, triangles: Uint32Array.of(0, 1, 2),
      }],
    } });
    assert.ok(rig.success);
    const carrier = AutoMovieKinematicsRigAdmission.admit({ rig: createBlockRig({
      id: "carrier", half: { x: 0.01, y: 0.01, z: 0.01 }, mass: 1, sites: [],
    }) });
    assert.ok(carrier.success);
    const during = { start: 0.25, end: 0.75 };
    const move = {
      place: { kind: "place", width: 3, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    } as const;
    const solids = led ? 1 : 0;
    let reads = 0;
    const input: AutoMoviePhysicsLooseSimulation.IProps = {
      bodies: [{ body: 0, rig: rig.value, loose: [0], shape: [], pieces: {
        body: 0, interval: { start: 0, end: 1 }, holder: -1, place: null, attitude: null,
        coordinates: [], still: new Float64Array(0),
      } }, { body: 1, rig: carrier.value, loose: [], shape: [], pieces: {
        body: 1, interval: { start: 0, end: 1 }, holder: -1, coordinates: [], still: new Float64Array(0),
        ...move,
      } }],
      interval: during, gravity: origin.position, start: [], most: 1e8,
      tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
      led: led ? [{ body: 1, link: 0, solid: carrier.value.rig.links[0]!.solids[0]!, material: null, move }] : [],
      holds: [], changes: [], laws: [], contacts: [],
      supports: [{ statement: 0, body: 0, part: 0, during, closes: 0.25, read() {
        ++reads;
        return rest.map((v, i) => i % 3 === 2 ? 0.125 : v);
      } }],
    };
    const simulate = AutoMoviePhysicsLooseSimulation.simulate;
    const whole = simulate({ ...input, interval: { start: during.start, end: 1 } });
    const held = simulate(input);
    assert.ok(held.success && whole.success && reads > 0);
    assert.equal(held.value.end[0]!.memory[5], solids);
    assert.equal(whole.value.end[0]!.memory[5], solids);
    const count = reads;
    const resume = { ...input, interval: { start: during.end, end: 1 }, start: held.value.end };
    // An expired half-open support contributes no new boundary. The carried
    // release marks the discontinuity that the uninterrupted run observed.
    const expiredOnly = simulate(resume);
    const free = simulate({ ...resume, supports: [] });
    const expired = simulate({ ...resume, releasedSupportAt: during.end });
    const released = simulate({ ...resume, supports: [], releasedSupportAt: during.end });
    assert.ok(expired.success && expiredOnly.success && free.success && released.success);
    assert.deepEqual(expiredOnly, free);
    assert.deepEqual(expired, released);
    assert.deepEqual(expired.value.end, whole.value.end);
    assert.deepEqual([...free.value.end[0]!.memory.slice(4, 6)], [0.5, solids]);
    assert.deepEqual([...released.value.end[0]!.memory.slice(4, 6)], [0.75, solids]);
    assert.deepEqual(free.value.end[0]!.places, released.value.end[0]!.places);
    assert.deepEqual(free.value.end[0]!.speeds, released.value.end[0]!.speeds);
    for (const delta of [-(2 ** -53), 2 ** -53])
      assert.deepEqual(simulate({ ...resume, releasedSupportAt: during.end + delta }), free);
    assert.equal(reads, count);
    const session = open(undefined, metered ? createJobTrial() : undefined);
    try {
      for (const marked of [false, false, true, true, false]) {
        const props = { ...resume, supports: [], ...(marked && { releasedSupportAt: during.end }) };
        const actual = session.ask((passes) => passes.simulateLoose("same", props));
        assert.deepEqual(actual, simulate(structuredClone(props)));
        assert.ok(actual.success);
        const state = actual.value.end[0]!;
        assert.deepEqual([...state.memory.slice(4, 6)], [marked ? 0.75 : 0.5, solids]);
        assert.deepEqual(state.places, Float64Array.of(0, 0, 0.125, 1, 0, 0.125, 0, 1, 0.125));
        if (marked) assert.deepEqual(actual.value.end, whole.value.end);
        else assert.deepEqual(actual.value.end, free.value.end);
      }
      assert.equal(reads, count);
      assert.deepEqual([session.count("execute", "loose"), session.count("reuse", "loose"),
        session.count("service", "loose")], [2, 3, 0]);
    } finally {
      session.close();
    }
  });

  test.each([false, true])("fitted sheet supports read the current target and never enter a content key (trial %s)", (metered) => {
    const trial = createJobTrial();
    const rest = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1);
    const rig = AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "panel", materials: [{ id: "cloth" }],
      links: [{ id: "root", mass: null, solids: [] }],
      loose: [{
        type: "sheet", id: "sleeve", material: "cloth", fixed: [], damping: 0,
        thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
        rest, triangles: Uint32Array.of(0, 1, 2),
      }],
    } });
    assert.ok(rig.success);
    const interval = { start: 0, end: 0.125 };
    let samples = 0;
    const input = (rate?: number): AutoMoviePhysicsLooseSimulation.IProps => ({
      bodies: [{
        body: 0, rig: rig.value, loose: [0], shape: [],
        pieces: {
          body: 0, interval, holder: -1, place: null, attitude: null,
          coordinates: [], still: new Float64Array(0),
        },
      }],
      interval, gravity: origin.position, start: [], most: 1e8,
      tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
      led: [], holds: [], changes: [], laws: [], contacts: [],
      ...(rate === undefined ? {} : { supports: [{
        statement: 0, body: 0, part: 0, during: interval,
        read(second) {
          ++samples;
          return Number.isFinite(rate)
            ? rest.map((value, index) => index % 3 === 1 ? value + rate * second : value)
            : null;
        },
      }] }),
    });
    const session = open(undefined, metered ? trial : undefined);
    try {
      const ask = (rate?: number) =>
        session.ask((passes) => passes.simulateLoose("sheet", input(rate)));
      const plain = ask();
      assert.ok(plain.success);
      for (const rate of [1, -1, 1]) {
        samples = 0;
        const before = trial.usage().spent;
        const moved = ask(rate);
        const count = samples;
        assert.ok(count > 0);
        const reference = createJobTrial();
        assert.deepEqual(moved, AutoMoviePhysicsLooseSimulation.simulate(input(rate), reference));
        assert.equal(samples, 2 * count);
        const after = trial.usage();
        const inner = reference.usage().spent;
        assert.equal(after.live, 0);
        assert.equal(after.spent.operations - before.operations,
          metered ? inner.operations + count * (1 + rest.length) : 0);
        assert.equal(after.spent.traversed - before.traversed,
          metered ? inner.traversed + count * rest.byteLength : 0);
        assert.ok(moved.success);
        const blocks = moved.value.loose[0]!;
        assert.equal(blocks.at(-1)!.interval.end, interval.end);
        for (const { places, interval: span } of blocks) {
            for (let k = 0; k < rest.length; ++k) {
              const last: number = places[places.length - rest.length + k]!;
              const expected: number = rest[k]! + (k % 3 === 1 ? rate * span.end : 0);
              assert.ok(nclose(last, expected, 0.001),
                `Expected coordinate ${k} = ${expected} at ${span.end} s, saw ${last} over ${blocks.length} blocks`);
            }
        }
      }
      const lost = ask(NaN);
      assert.ok(!lost.success && lost.errors.some(({ kind }) => kind === "missing"));
      const settled = trial.usage();
      assert.equal(settled.live, 0);
      assert.deepEqual(ask(), plain);
      assert.deepEqual(trial.usage(), settled);
      assert.equal(session.count("service", "loose"), 4);
      assert.equal(session.count("execute", "loose"), 1);
      assert.equal(session.count("reuse", "loose"), 1);
      if (metered) {
        for (const failure of ["none", "read", "hold"]) {
          const trace: string[] = [];
          const worlds = new Map<ArrayBufferLike, number>();
          const guarded = open(undefined, {
            ...trial,
            hold(buffer) {
              const index = worlds.get(buffer);
              if (index === undefined) return trial.hold(buffer);
              trace.push("hold " + index);
              if (index === 1 && failure === "hold") throw new Error("world refused");
              const release = trial.hold(buffer);
              return () => {
                trace.push("drop " + index);
                release();
              };
            },
          });
          try {
            const props = input(1);
            const support = props.supports![0]!;
            const simulate = () => guarded.ask((passes) => passes.simulateLoose("sheet", {
              ...props,
              supports: [{
                ...support,
                read(second, side) {
                  if (worlds.size === 1 && failure === "read") throw new Error("world lost");
                  const world = support.read(second, side);
                  assert.ok(world);
                  worlds.set(world.buffer, worlds.size);
                  return world;
                },
              }],
            }));
            if (failure === "none") {
              assert.ok(simulate().success);
              assert.ok(worlds.size >= 2);
              const expected = ["hold 0"];
              for (let i = 1; i < worlds.size; ++i)
                expected.push("hold " + i, "drop " + (i - 1));
              expected.push("drop " + (worlds.size - 1));
              assert.deepEqual(trace, expected);
            } else {
              assert.throws(simulate, failure === "read" ? /world lost/ : /world refused/);
              assert.deepEqual(trace, failure === "read"
                ? ["hold 0", "drop 0"]
                : ["hold 0", "hold 1", "drop 0"]);
            }
            assert.equal(trial.usage().live, 0);
          } finally {
            guarded.close();
          }
        }
      }
    } finally {
      session.close();
    }
  });

  test("a way over a hanging cord depends on its length and the mass it carries", () => {
    const over = (mass: number | null, half: number): AutoMovieKinematicsPathLaying.IProps => ({
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      way: {
        type: "course", seconds: null, keys: null, surface: null, solid: null,
        start: {
          at: { position: { x: 0, y: 1, z: -4 }, rotation: still },
          along: { x: 0, y: 0, z: 1 }, bend: null, rate: null,
        },
        course: {
          type: "route", frame: { type: "world" }, in: { type: "world" }, attitude: { type: "free" },
          pieces: [{ kind: "straight", length: 4 }],
        },
        heights: {
          grounds: [], span: 1,
          decks: [{
            id: "bridge", width: 1, mass,
            cord: {
              from: { x: 0, y: 0, z: -4 }, to: { x: 0, y: 0, z: 4 }, lengths: [half, half],
              density: 0.1, stretch: null, bend: 0, gravity: { x: 0, y: -9.8, z: 0 }, loads: [],
            },
          }],
        },
      },
    });
    const session = open();
    try {
      const ask = (mass: number | null, half: number) =>
        session.ask((passes) => passes.layWay("bridge", over(mass, half)));
      const counts = () => [session.count("execute", "way"), session.count("reuse", "way")];
      const first = ask(100, 5);
      assert.ok(!first.success && first.value);
      assert.deepEqual(first.errors.map(({ kind }) => kind), ["undecided"]);
      // Each half spans four metres horizontally with five metres of cord.
      const begin = new Float64Array(3);
      const middle = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(first.value.place, 0, "right", begin);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(first.value.place, 1, "left", middle);
      assert.ok(nclose(middle[1]! - begin[1]!, -3, 0.001));
      assert.deepEqual(ask(100, 5), first);
      assert.deepEqual(counts(), [1, 1]);
      for (const [mass, length, cause, executions] of [
        [null, 5, "missing", 2], [100, 4, "conflict", 3],
      ] as const) {
        const edited = ask(mass, length);
        assert.ok(!edited.success && edited.value);
        assert.deepEqual(edited.errors.map(({ kind }) => kind), [cause, "uncalculated"]);
        assert.deepEqual(edited, AutoMovieKinematicsPathLaying.lay(over(mass, length)));
        assert.deepEqual(counts(), [executions, executions - 1]);
        assert.deepEqual(ask(100, 5), first);
        assert.deepEqual(counts(), [executions, executions]);
      }
    } finally {
      session.close();
    }
  });

  test("moving a distant third body leaves the cart's hanging deck way alone", () => {
    const base = hingedStaging(0);
    const bridge: IAutoMovieRig = {
      type: "rig", id: "bridge",
      materials: [{ id: "rope", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "posts", mass: null, solids: [] }],
      loose: [{
        type: "cord", id: "rope", material: "rope", closed: false, radius: 0.05,
        density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0.5,
        rest: Float64Array.of(0, 0, -5, 0, 0, 0, 0, 0, 5),
        fixed: [{ link: "posts", points: Uint32Array.of(0, 2), at: Float64Array.of(0, 0, -4, 0, 0, 4) }],
      }],
    };
    const cart = createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 100, sites: [] });
    const stage = (x: number): IAutoMovieStaging => ({
      ...base, id: "crossing",
      bodies: [
        { id: "bridge", rig: bridge, fixed: true, start: { in: { type: "world" }, place: origin } },
        { id: "cart", rig: cart, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.1, z: -4 }, rotation: still } } },
        { id: "arm", rig: HINGED, fixed: true, start: { in: { type: "world" }, place: { position: { x, y: 0, z: 0 }, rotation: still } } },
      ],
      statements: [
        ...base.statements.slice(0, 2),
        {
          type: "path", id: "crosses", pace: { type: "eased" },
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
          course: {
            type: "route", frame: onBody("cart"), in: { type: "world" }, attitude: { type: "free" },
            pieces: [{ kind: "straight", length: 4 }], onto: ["bridge"],
          },
        },
      ],
    });
    const run = (positions: readonly number[]) => {
      let executions = 0;
      let decks = 0;
      const { compile, database } = watchStaging({
        observe({ type, name }) {
          if (name === "stagingCompilation.way" && type === "execute") ++executions;
        },
        watch: (passes) => ({
          layWay(unit, props) {
            if (props.way.type === "course" && props.way.heights?.decks?.some(
              (deck) => deck.id === "bridge" && deck.mass === 100,
            )) ++decks;
            return passes.layWay(unit, props);
          },
        }),
      });
      try {
        const answers = positions.map((x) => {
          const answer = read(database, (context) => compile(context, { staging: stage(x) }));
          assert.ok(answer.value);
          assert.ok(decks > 0);
          assert.equal(executions, 1);
          return answer;
        });
        return answers;
      } finally {
        database.close();
      }
    };
    const [original, edited, undo] = run([20, 25, 20]);
    assert.notDeepEqual(edited, original);
    assert.deepEqual(edited, run([25])[0]);
    assert.deepEqual(undo, original);
  });

  test.each([false, true])("equal supplied digests retain distinct admissions in reverse order %s", (reverse) => {
    const db = createDatabase();
    try {
      const records = AutoMovieCompilerRecording.create({ registry: db });
      let projections = 0;
      const prepare = registerPasses({
        record: (definition) => records.record({
          ...definition,
          compute(context, input, before) {
            const answer = definition.compute(context, input, before);
            if (definition.name === "stagingCompilation.rig") ++projections;
            if (definition.name !== "stagingCompilation.canonicalRig" || !answer.success) return answer;
            return { ...answer, value: Object.assign({}, answer.value, { digest: "same" }) };
          },
        }),
      });
      const { location: _location, ...arm } = rigAt(1);
      const changed: IAutoMovieRig = {
        ...arm,
        joints: arm.joints!.map((joint) => joint.id === "to-left" && joint.motion.type === "axes"
          ? { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) =>
            ({ ...axis, range: { least: -120, most: 120 } })) } }
          : joint),
      };
      const [a, b] = reverse ? [changed, arm] as const : [arm, changed] as const;
      const keep = ["left"];
      const rigs = [a, b, structuredClone(b), a];
      const direct = rigs.map((rig) => {
        const result = AutoMovieKinematicsRigAdmission.admit({ rig });
        assert.ok(result.success);
        return AutoMovieKinematicsRigAdmission.project({ ...result.value, digest: "same" }, keep);
      });
      const actual = rigs.map((rig) => read(db, (context) => prepare(context).admitRig("arm", { rig, keep })));
      assert.equal(projections, 2);
      assert.deepEqual(actual, direct);
      assert.throws(() => assert.deepEqual(actual[0], direct[1]), assert.AssertionError);
    } finally {
      db.close();
    }
  });

  test.each([false, true])("equal supplied digests retain ordered solids and findings in reverse order %s", (reverse) => {
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: HINGED });
    assert.ok(admitted.success);
    const shape = (radius: number): IAutoMovieResolvedRig => ({
      ...admitted.value, digest: "same",
      rig: {
        ...HINGED,
        links: HINGED.links.map((link) => link.id !== "limb" ? link : {
          ...link, solids: [{ kind: "sphere", id: "ball", material: "steel", radius, transform: origin }],
        }),
      },
    });
    const a = shape(reverse ? -1 : 0.125);
    const b = shape(reverse ? 0.125 : -1);
    const groups = [[a, b, structuredClone(a)], [b, a, b], [a], [b], [a, b, a]];
    const direct = groups.map((rigs) => AutoMovieKinematicsClearanceMeasuring.prepare({ rigs }));
    const session = open();
    try {
      const actual = groups.map((rigs) => session.ask((passes) => passes.prepareClearance("arm", { rigs })));
      assert.equal(session.count("execute", "rigClearance"), 2);
      assert.equal(session.count("execute", "clearanceAssembly"), 2);
      assert.deepEqual(actual, direct);
      assert.throws(() => assert.deepEqual(actual[0], direct[1]), assert.AssertionError);
    } finally {
      session.close();
    }
  });

  test("the session keeps what a pass built, and nobody writes into it afterwards", (): void => {
    const play = (promised: boolean, guarded: boolean) => {
      const built: Set<unknown> = new Set();
      const names: Set<string> = new Set();
      let kept: number = 0;
      const copied: string[] = [];
      const { compile, database } = watchStaging({
        wrap: (records) => ({
          record: <Input, Output, Kind extends string, Fallback>(
            definition: IAutoMovieCompilerRecords.IDefinition<Input, Output, Kind, Fallback>,
          ) => {
            const call = records.record<Input, Output, Kind, Fallback>({
              ...definition,
              settled: promised && definition.settled === true,
              compute: (context, input, before) => {
                const answer = definition.compute(context, input, before);
                if (!definition.settled) return answer;
                names.add(definition.name);
                built.add(answer.value);
                // What is frozen as soon as it is answered refuses every later write.
                if (guarded) freezePlain(answer);
                return answer;
              },
            });
            return (context: IAutoMovieCompilerQueryContext, input: Input) => {
              const answer = call(context, input);
              if (definition.settled)
                if (built.has(answer.value)) ++kept;
                else copied.push(definition.name);
              return answer;
            };
          },
        }),
      });
      try {
        // The session compiles inside a computation. Whoever asks from outside gets copies.
        const stagings: Readonly<Record<string, IAutoMovieStaging>> = {
          first: hingedStaging(30), edited: hingedStaging(45), walk: stageLimbWalk("flat", "walk"),
        };
        const whole = query(database, "whole", (context, name) => compile(context, { staging: stagings[name]! }));
        const answers = Object.keys(stagings).map((name) => read(database, (context) => whole(context, name)));
        return { answers, names, kept, copied };
      } finally {
        database.close();
      }
    };
    const promised = play(true, false);
    assert.deepEqual(promised.copied, []);
    assert.ok(promised.kept > 0);
    for (const pass of ["reading", "times", "base", "pose", "approach", "motion", "report"])
      assert.ok(promised.names.has(`stagingCompilation.${pass}`), pass);
    const guarded = play(true, true);
    assert.deepEqual(guarded.answers, promised.answers);
    // Without the promise the session has to take copies.
    const copying = play(false, false);
    assert.ok(copying.copied.length > 0);
    assert.deepEqual(copying.answers, promised.answers);
  });

  test("a recorded base keeps a finished edition across a changed key, a jump and a return", () => {
    const session = open();
    const initial = hingedStaging(0);
    const at = (id: string) => ({ type: "instant", id } as const);
    const input = (start: number, end: number): AutoMovieKinematicsBaseLaying.IProps => {
      const opened = session.ask((passes) => AutoMovieKinematicsStagingOpening.read({
        passes,
        rig: () => assert.fail("The arm has its own rig."),
        staging: {
          ...initial,
          bodies: [{
            id: "arm", rig: HINGED, fixed: true,
            start: { in: { type: "world" }, place: origin, values: [{ of: "hinge", axis: "turn", value: 0 }] },
          }],
          statements: [
            ...initial.statements.slice(0, 2),
            { type: "instant", id: "middle", at: { type: "second", second: 1 } },
            {
              type: "base", id: "lift", body: "arm", pace: { type: "keyed" },
              during: { type: "interval", from: at("start"), to: at("stop") },
              keys: [start, 15, end].map((value, i) => ({
                at: at(["start", "middle", "stop"][i]!),
                values: [{ of: "hinge", axis: "turn", value, rate: 0 }],
              })),
            },
          ],
        },
      }));
      assert.ok(opened.success);
      const { staging } = opened.value;
      const seconds = Float64Array.from(staging.moments, (moment, i) => i === 0 ? 0 : moment.second ?? 2);
      const { value: schedule } = session.ask((passes) => passes.cutPhases({ staging, seconds, missed: [] }));
      return { staging, schedule, carried: [] };
    };
    try {
      const answers = [[0, 30], [0, 30], [0, 45], [5, 45], [0, 30]].map(([start, end]) => {
        const props = input(start!, end!);
        const expected = AutoMovieKinematicsBaseLaying.lay(props);
        const actual = session.ask((passes) => passes.layBase("arm", props));
        assert.equal(actual.success, start === 0);
        assert.deepEqual(actual, expected);
        return actual;
      });
      assert.deepEqual([session.count("execute", "base"), session.count("reuse", "base")], [4, 1]);
      assert.notDeepEqual(answers[0]!.value, answers[2]!.value);
      assert.deepEqual(answers[0], answers[4]);
      assert.deepEqual(answers[0], AutoMovieKinematicsBaseLaying.lay(input(0, 30)));
    } finally {
      session.close();
    }
  });

  test("a bound pose and a custom reach count only their own solver work", () => {
    const first = createJobTrial();
    const next = createJobTrial({ attempts: 0 });
    let active: ReturnType<typeof createJobTrial> | undefined;
    const session = open(undefined, () => active);
    try {
      const input = poseInput(openStaging(session, 30).staging, Float64Array.of(0));
      input.part.statements[0] = input.staging.statements.findIndex(({ statement }) => statement.type === "goal");
      const reference = createJobTrial();
      const answer = AutoMovieKinematicsPoseSolve.solve(structuredClone(input), reference);
      assert.ok(answer.success);
      const { spent, allocated } = reference.usage();
      assert.ok(spent.attempts > 0 && spent.operations > 0);
      assert.ok(allocated >= Float64Array.BYTES_PER_ELEMENT);
      active = first;
      const run = (question: AutoMovieKinematicsPoseSolve.IProps) =>
        session.ask((passes) => passes.solvePose("hinge", question));
      assert.deepEqual(run(input), answer);
      const before = first.usage();
      assert.deepEqual(before.spent, spent);
      assert.deepEqual([before.allocated, before.live], [allocated, 0]);
      active = next;
      const empty = next.usage();
      assert.deepEqual(run(structuredClone(input)), answer);
      assert.deepEqual(next.usage(), empty);
      const boundReach: typeof AutoMovieKinematicsReach.bound = (props) => AutoMovieKinematicsReach.bound(props);
      assert.deepEqual(run({ ...input, boundReach }), answer);
      const after = next.usage();
      assert.deepEqual(after.spent, spent);
      assert.deepEqual([after.allocated, after.live, after.exceeded], [allocated, 0, "attempts"]);
      assert.deepEqual(first.usage(), before);
      assert.deepEqual([session.count("execute", "pose"), session.count("reuse", "pose"), session.count("service", "pose")],
        [1, 1, 1]);
    } finally {
      session.close();
    }
  });

  test("a pose is solved once for its unit, whoever asks, and again when what it reads has changed", (): void => {
    const session = open();
    try {
      const input = poseInput(openStaging(session, 30).staging, Float64Array.of(0));
      const solved = AutoMovieKinematicsPoseSolve.solve(input);
      assert.ok(solved.success);
      // A pass that is handed in calculates nothing by itself, so it makes no other question.
      const answers = session.ask((passes) => [
        passes.solvePose("arm", input),
        passes.solvePose("arm", { ...input, boundReach: AutoMovieKinematicsReach.bound }),
      ]);
      answers.push(session.ask((passes) => passes.solvePose("arm", input)));
      for (const answer of answers) assert.deepEqual(answer.value, solved.value);
      assert.deepEqual([session.count("execute", "pose"), session.count("reuse", "pose")], [1, 2]);

      const other = poseInput(openStaging(session, 45).staging, Float64Array.of(0));
      const again = session.ask((passes) => passes.solvePose("arm", other));
      assert.deepEqual(again.value, AutoMovieKinematicsPoseSolve.solve(other).value);
      assert.equal(session.count("execute", "pose"), 2);
    } finally {
      session.close();
    }
  });

  test("a changed goal in the same solve scope invalidates the pose and undo reuses it", () => {
    const session = open();
    try {
      const staging = structuredClone(openStaging(session, 30).staging);
      const index = staging.statements.findIndex(({ statement }) => statement.type === "goal");
      const goal = staging.statements[index]!.statement;
      assert.ok(goal.type === "goal" && goal.aim.type === "measure");
      const limits = goal.aim.within;
      const input = poseInput(staging, Float64Array.of(0));
      input.part.statements[0] = index;
      session.ask((passes) => {
        const solve = (angle: number) => {
          Object.assign(limits, { least: angle, most: angle });
          const fresh = AutoMovieKinematicsPoseSolve.solve(structuredClone(input));
          const answer = passes.solvePose("arm", input);
          assert.ok(fresh.success && answer.success);
          assert.deepEqual(answer.value, fresh.value);
          return answer.value;
        };
        const first = solve(30);
        assert.notDeepEqual(solve(45), first);
        assert.deepEqual(solve(30), first);
        return first;
      });
      assert.equal(session.count("execute", "pose"), 2);
      assert.equal(session.count("reuse", "pose"), 1);
    } finally {
      session.close();
    }
  });

  test("different rate requests reuse the same swept arm only through one prepared play", () => {
    let reads = 0;
    let nested: (() => void) | undefined;
    const session = open(() => {
      ++reads;
      const run = nested;
      nested = undefined;
      run?.();
    });
    try {
      const { staging } = openStaging(session, 0);
      const zero = { x: 0, y: 0, z: 0 };
      const props = poseInput(staging, Float64Array.of(0));
      const input: AutoMovieKinematicsPoseSolve.IProps = {
        ...props,
        part: { ...props.part, statements: Int32Array.from(staging.statements.flatMap(({ rank }, i) => rank === null ? [] : [i])) },
        near: { bodies: [{ ...props.near.bodies[0]!, velocity: { linear: zero, angular: zero }, rates: Float64Array.of(2) }] },
        rounds: 0,
      };
      const limited = { ...input, rates: { least: Float64Array.of(-1), most: Float64Array.of(1) } };
      let calls = 0;
      session.ask((passes) => {
        const compare = (question: AutoMovieKinematicsPoseSolve.IProps) => {
          const expected = AutoMovieKinematicsPoseSolve.solve(question);
          reads = 0;
          const answer = passes.solvePose("read/" + ++calls, question);
          assert.deepEqual(answer, expected);
          return { reads, answer };
        };
        const first = compare(input);
        assert.ok(first.answer.success);
        const warm = compare(limited);
        assert.ok(warm.answer.success);
        assert.equal(session.count("service", "poseSurfaces"), 1);
        const cold = compare({ ...limited, staging: { ...staging } });
        assert.equal(session.count("service", "poseSurfaces"), 2);
        assert.ok(cold.reads > warm.reads);
        assert.ok(compare(limited).reads > warm.reads);
        for (const change of [
          { side: "right" as const }, { second: 0 }, { second: -0 }, { costs: Float64Array.of(2) },
        ]) assert.ok(compare({ ...limited, ...change }).reads > warm.reads);
        limited.costs[0] = 0;
        assert.ok(!compare(limited).answer.success);
        limited.costs[0] = 1;
        assert.ok(compare(limited).answer.success);
        assert.equal(session.count("execute", "pose"), calls);
      });

      // A second read can start while the first solver still owns its
      // context. Neither the nested answer nor its failure may leak out.
      nested = () => {
        const bad = { ...limited, costs: Float64Array.of(0) };
        const result = session.ask((passes) => passes.solvePose("nested", bad));
        assert.deepEqual(result, AutoMovieKinematicsPoseSolve.solve(bad));
        assert.ok(!result.success);
      };
      const result = session.ask((passes) => passes.solvePose("outer", limited));
      assert.equal(nested, undefined);
      assert.deepEqual(result, AutoMovieKinematicsPoseSolve.solve(limited));
      assert.equal(session.count("execute", "pose"), calls + 2);
    } finally {
      session.close();
    }
  });

  test("different rate requests in one play keep their own recorded answers", () => {
    const session = open();
    try {
      const props = poseInput(openStaging(session, 30).staging, Float64Array.of(0));
      const near = { bodies: [{ ...props.near.bodies[0]!, rates: Float64Array.of(0) }] };
      const inputs = [0, 2, -2].map((limit) => ({
        ...props, near, rates: { least: Float64Array.of(limit), most: Float64Array.of(limit) },
      }));
      const expected = inputs.map((input) => AutoMovieKinematicsPoseSolve.solve(input));
      const found = session.ask((passes) =>
        inputs.map((input, index) => passes.solvePose("arm/" + index, input)));
      assert.deepEqual(found, expected);
      assert.deepEqual(session.ask((passes) => passes.solvePose("arm/1", inputs[1]!)), expected[1]);
      assert.deepEqual([session.count("execute", "pose"), session.count("reuse", "pose")], [3, 1]);
    } finally {
      session.close();
    }
  });

  test("a buffer that its owner has written to is another question", (): void => {
    const session = open();
    try {
      const near = Float64Array.of(0);
      const input = poseInput(openStaging(session, 30).staging, near);
      session.ask((passes) => passes.solvePose("arm", input));
      near[0] = 10;
      const answer = session.ask((passes) => passes.solvePose("arm", input));
      assert.equal(session.count("execute", "pose"), 2);
      assert.deepEqual(answer.value, AutoMovieKinematicsPoseSolve.solve(input).value);
    } finally {
      session.close();
    }
  });

  test("an approach is laid once for its unit and again for another end", (): void => {
    const session = open();
    try {
      const laid = AutoMovieKinematicsApproachLaying.lay(approachInput(30));
      assert.ok(laid.success);
      for (let round: number = 0; round < 2; ++round)
        assert.deepEqual(session.ask((passes) => passes.layApproach("arm", approachInput(30))).value, laid.value);
      assert.deepEqual([session.count("execute", "approach"), session.count("reuse", "approach")], [1, 1]);
      session.ask((passes) => passes.layApproach("arm", approachInput(45)));
      assert.equal(session.count("execute", "approach"), 2);
    } finally {
      session.close();
    }
  });

  test("independent wanted edit keeps a prepared check behind the compiler surface binding for one request", () => {
    const session = open();
    try {
      const { staging, reads } = openStaging(session, 30);
      const schedule = session.ask((passes) =>
        passes.cutPhases({ staging, seconds: Float64Array.of(0, 2, 0, 2), missed: [] }).value);
      const base = AutoMovieKinematicsBaseChecking.prepare({ staging, reads, schedule });
      const visits: number[] = [];
      const prepared: AutoMovieKinematicsBaseChecking.IPrepared = {
        ...base,
        parts: (props, rig, statement) => base.parts(props,
          (body) => { visits.push(-1 - body); return rig(body); },
          (number) => { visits.push(number); return statement(number); }),
      };
      const movement = session.ask((passes) => passes.layBase("arm", { staging, schedule, carried: [] }));
      assert.ok(movement.success && movement.value.length > 0);
      for (const pieces of [[], movement.value]) {
        const input: AutoMovieKinematicsBaseChecking.IProps = {
          staging, reads, schedule, masses: [], pieces, wanted: [], clearances: [],
          interval: { start: 0, end: 2 }, last: null,
        };
        const cold = AutoMovieKinematicsBaseChecking.check(input);
        assert.ok(cold.success);
        let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
        for (let request = 0; request < 2; ++request)
          session.ask((passes) => {
            for (let round = 0; round < 3; ++round) {
              const result: ReturnType<typeof passes.checkBase> = passes.checkBase("arm", { ...input, prepared, last });
              assert.ok(result.success);
              assert.deepEqual(result.value, cold.value);
              assert.deepEqual(visits.splice(0), round === 0 ? [-1, 0, 1, 2] : []);
              const checked: AutoMovieKinematicsBaseChecking.IChecked = round === 1
                ? { ...result.value, violations: result.value.violations.slice() }
                : result.value;
              last = { ...input, checked };
            }
          });
      }
      assert.equal(session.count("service", "check"), 12);
    } finally {
      session.close();
    }
  });

  test("independent wanted edit records ordered declaration slots across insertion, reordering and undo", () => {
    const db = createDatabase();
    const original = hingedStaging(30);
    let calls = 0;
    const readOrder = db.register<string, string[], never>({
      name: "staging.order",
      execute(context, { input }) {
        ++calls;
        const data = readStaging(context.member("staging", input)!);
        return {
          success: true,
          value: [...data.bodies, ...data.statements].map((one) => "id" in one ? one.id ?? "" : ""),
        };
      },
    });
    const at = (staging: IAutoMovieStaging, order: readonly string[], expected: number): void => {
      const published = db.submit("", [staging]);
      assert.ok(published.success, JSON.stringify(published.success ? [] : published.errors));
      assert.deepEqual(read(db, (context) => readOrder(context, { input: original.id })).value, order);
      assert.equal(calls, expected);
      const record = [...db.store.records.values()].find(({ query }) => query.name === "staging.order")!;
      const paths = record.edges.flatMap((edge) => edge.type === "input" && edge.mode === "value" &&
        (edge.path[0] === "statements" || edge.path[0] === "bodies") ? [edge.path] : []);
      assert.deepEqual(paths, [
        ["bodies", "length"], ...staging.bodies.map((_, index) => ["bodies", index]),
        ["statements", "length"],
        ...staging.statements.map((_, index) => ["statements", index]),
      ]);
    };
    const [start, stop, lift] = original.statements;
    const added: IAutoMovieStaging = {
      ...original, statements: [start!, stop!, { type: "instant", id: "middle", at: { type: "second", second: 1 } }, lift!],
    };
    try {
      at(original, ["arm", "start", "stop", "lift"], 1);
      at(added, ["arm", "start", "stop", "middle", "lift"], 2);
      at({ ...added, statements: [stop!, start!, ...added.statements.slice(2)] }, ["arm", "stop", "start", "middle", "lift"], 3);
      at(original, ["arm", "start", "stop", "lift"], 4);
      at({ ...original, location: { file: "new.ts", line: 3, column: 1 } }, ["arm", "start", "stop", "lift"], 4);
      const arm = original.bodies[0]!;
      const second = { ...arm, id: "other", rig: { ...HINGED, id: "other-arm" } };
      at({ ...original, bodies: [arm, second] }, ["arm", "other", "start", "stop", "lift"], 5);
      at({ ...original, bodies: [second, arm] }, ["other", "arm", "start", "stop", "lift"], 6);
      at(original, ["arm", "start", "stop", "lift"], 7);
    } finally {
      db.close();
    }
  });

  test("a check and a look at the clearances are kept nowhere, and an observer counts each", (): void => {
    const session = open();
    try {
      const { staging, reads } = openStaging(session, 30);
      const { rig } = staging.bodies[0]!;
      for (let round: number = 0; round < 2; ++round)
        session.ask((passes) => {
          const { value: schedule } = passes.cutPhases({ staging, seconds: Float64Array.of(0, 2, 0, 2), missed: [] });
          const prepared = passes.prepareClearance("arm", { rigs: [rig] }).value;
          assert.ok(passes.measureClearances("arm", { staging, prepared, pieces: [], schedule, moving: [], later: [], last: null }).success);
          assert.ok(passes.checkBase("arm", {
            staging, reads, pieces: [], masses: [], clearances: [], wanted: [], schedule, interval: { start: 0, end: 2 }, last: null,
          }).success);
        });
      for (const pass of ["clearances", "check"])
        assert.deepEqual([session.count("service", pass), session.count("execute", pass), session.count("reuse", pass)], [2, 0, 0], pass);
    } finally {
      session.close();
    }
  });

  test("only a new shape reaches physics when a clearance assembly changes", () => {
    const block = (x: number): IAutoMovieResolvedRig => {
      const admitted = AutoMovieKinematicsRigAdmission.admit({
        rig: createBlockRig({ id: "bar", half: { x, y: 0.125, z: 0.125 }, mass: 1, sites: [] }),
      });
      assert.ok(admitted.success);
      return admitted.value;
    };
    const small = block(0.125);
    const wide = block(0.5);
    const costs: number[][] = [];
    for (const count of [4, 8, 16]) {
      let lookups = 0;
      const db = createDatabase({
        observe({ name, type }) {
          if (name === "stagingCompilation.rigClearance" && (type === "execute" || type === "reuse"))
            ++lookups;
        },
      });
      // A record computes only what it cannot find again.
      const computed: { readonly name: string; readonly input: unknown; readonly value: unknown }[] = [];
      const computedBy = (name: string) => computed.filter((one) => one.name === `stagingCompilation.${name}`);
      try {
        const records = AutoMovieCompilerRecording.create({ registry: db });
        const prepare = registerPasses({
          record: (definition) => records.record({
            ...definition,
            compute: (context, input, before) => {
              const answer = definition.compute(context, input, before);
              computed.push({ name: definition.name, input, value: answer.value });
              return answer;
            },
          }),
        });
        const prove = (bodies: AutoMoviePhysicsClearancePreparing.IPrepared) => {
          let placements = 0;
          const proof = AutoMoviePhysicsClearanceProof.prove({
            bodies,
            pairs: [
              { type: "apart", a: 0, b: count - 1, gap: 0.01 },
              { type: "apart", a: 0, b: 1, gap: 0.01 },
            ],
            domain: [{ from: 0, to: 0 }], resolution: Float64Array.of(0.5),
            slack: 0.001, until: "whole", most: 16,
            place(_, out) {
              ++placements;
              for (let i = 0; i < count; ++i) {
                const x = i === 0 ? 0 : i === 1 ? -0.5 : i === count - 1 ? 0.5 : 3 + i;
                out.set([x, 0, 0, 0, 0, 0, 1], 7 * i);
              }
            },
            vary() {
              throw new Error("A single pose has no motion to bound.");
            },
          });
          assert.equal(placements, 1);
          assert.ok(proof.success);
          return proof;
        };
        const check = (edited: number, builds: number, assembled: number) => {
          const rigs = Array.from({ length: count }, (_, i) => structuredClone(i === edited ? wide : small));
          const fresh = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs });
          assert.ok(fresh.success);
          const expected = prove(fresh.value.bodies);
          assert.equal(expected.value[0]!.type, edited === count - 1 ? "below" : "clear");
          assert.equal(expected.value[1]!.type, edited === 1 ? "below" : "clear");
          computed.length = 0;
          let readsOfDigest = 0;
          const tracked = rigs.map((rig) => ({
            ...rig,
            get digest() { ++readsOfDigest; return rig.digest; },
          }));
          lookups = 0;
          const answer = read(db, (context) => prepare(context).prepareClearance("assembly", { rigs: tracked }));
          costs.push([lookups, readsOfDigest]);
          assert.deepEqual(answer, fresh);
          assert.deepEqual(prove(answer.value.bodies), expected);
          // Only a rig that is new is prepared, each by itself.
          assert.deepEqual(
            computedBy("rigClearance").map(({ input }) => (input as { rig: IAutoMovieResolvedRig }).rig),
            builds ? [edited === -1 ? small : wide] : [],
          );
          assert.deepEqual(
            ["clearanceBodies", "clearanceAssembly"].map((name) => computedBy(name).length),
            [assembled, assembled],
          );
          for (const { input, value } of computedBy("clearanceBodies")) {
            const { parts } = input as {
              readonly parts: readonly ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.prepare>[];
            };
            const { cores } = value as AutoMoviePhysicsClearancePreparing.IPrepared;
            assert.equal(parts.length, count);
            for (const [index, part] of parts.entries()) {
              assert.ok(part.value.bodies.cores[0]![0]);
              assert.equal(cores[index]![0], part.value.bodies.cores[0]![0]);
            }
            // Reusing the right reference alone would miss a discarded rebuild.
            // An assembly of roots needs no access to any shape description.
            let reads = 0;
            const guarded = parts.map((part) => ({
              ...part,
              value: {
                ...part.value,
                bodies: {
                  ...part.value.bodies,
                  links: part.value.bodies.links.map((link) => ({
                    ...link,
                    get solids() {
                      ++reads;
                      return link.solids;
                    },
                  })),
                },
              },
            }));
            const bodies = AutoMoviePhysicsClearancePreparing.join({
              parts: guarded.map((part) => part.value.bodies),
            });
            const whole = AutoMovieKinematicsClearanceMeasuring.join({ parts: guarded, bodies });
            assert.equal(reads, 0);
            assert.deepEqual(whole, fresh);
            assert.ok(reads > 0, "comparing the shapes reads them");
          }
          return answer.value.bodies;
        };
        const original = check(-1, 1, 1);
        check(-1, 0, 0);
        check(count - 1, 1, 1);
        check(1, 0, 1);
        check(-1, 0, 0);
        assert.equal(prove(original).value[0]!.type, "clear");
      } finally {
        db.close();
      }
    }
    assert.deepEqual(costs, [4, 8, 16].flatMap((n) => [
      [1, n], [0, n], [2, n], [2, n], [0, n],
    ]));
  });

  test("a single rig keeps its clearance and ordered faults without assembling bodies", () => {
    const runs: string[] = [];
    const db = createDatabase({
      observe({ name, type }) {
        if (type === "execute" || type === "reuse") runs.push(`${name} ${type}`);
      },
    });
    try {
      const records = AutoMovieCompilerRecording.create({ registry: db });
      let single: unknown;
      const prepare = registerPasses({
        record: (definition) => {
          const fetch = records.record(definition);
          return (context, input) => {
            const result = fetch(context, input);
            if (definition.name === "stagingCompilation.rigClearance") single = result;
            return result;
          };
        },
      });
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: HINGED });
      assert.ok(admitted.success);
      const rig = admitted.value;
      const damaged: IAutoMovieResolvedRig = {
        ...rig,
        digest: "",
        rig: {
          ...rig.rig,
          links: rig.rig.links.map((link) => link.id !== "limb" ? link : {
            ...link,
            solids: [
              { kind: "sphere", id: "small", material: "steel", radius: -1, transform: origin },
              ...link.solids,
              { kind: "sphere", id: "large", material: "steel", radius: -2, transform: origin },
            ],
          }),
        },
      };
      const ask = (one: IAutoMovieResolvedRig) => {
        const rigs = [one];
        const answer = read(db, (context) => {
          single = undefined;
          const result = prepare(context).prepareClearance("arm", { rigs });
          assert.ok(result === single, "the pass returns the rig record itself");
          return result;
        });
        assert.deepEqual(answer, AutoMovieKinematicsClearanceMeasuring.prepare({ rigs }));
        return answer;
      };
      const first = ask(rig);
      assert.ok(first.success);
      assert.deepEqual(ask(structuredClone(rig)), first);
      const partial = ask(damaged);
      assert.ok(!partial.success);
      assert.deepEqual(partial.errors.map(({ value, segments }) => [value, segments]), [
        ["small", ["links", 1, "solids", 0]],
        ["large", ["links", 1, "solids", 2]],
      ]);
      assert.deepEqual(partial.value.bodies.links[1]!.solids.map(({ id }) => id), ["bar"]);
      assert.deepEqual(ask(rig), first);
      assert.deepEqual(runs, [
        "stagingCompilation.rigClearance execute",
        "stagingCompilation.rigClearance reuse",
        "stagingCompilation.rigClearance execute",
        "stagingCompilation.rigClearance reuse",
      ]);
    } finally {
      db.close();
    }
  });

  test("one clearance assembly looks up each distinct digest once and retains every occurrence", (): void => {
    const lookups: string[] = [];
    const db = createDatabase({
      observe({ type, name }) {
        if (name === "stagingCompilation.rigClearance" && (type === "execute" || type === "reuse"))
          lookups.push(type);
      },
    });
    try {
      const prepare = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const a = AutoMovieKinematicsRigAdmission.admit({ rig: HINGED });
      const b = AutoMovieKinematicsRigAdmission.admit({
        rig: { ...HINGED, id: "pole", links: [HINGED.links[1]!], joints: [], sites: [] },
      });
      assert.ok(a.success && b.success);
      const damaged = (id: string): IAutoMovieResolvedRig => ({
        ...a.value, digest: "",
        rig: {
          ...a.value.rig,
          links: a.value.rig.links.map((link) => link.id !== "limb" ? link : {
            ...link,
            solids: [{ kind: "sphere", id, material: "steel", radius: -1, transform: origin }],
          }),
        },
      });
      const first = damaged("first");
      const second = damaged("second");
      const identified = { ...first, digest: AutoMovieGeometryPlainContentOperations.digestPlainContent(first.rig) };
      const groups = [
        [a.value, b.value, a.value],
        [a.value, b.value, a.value],
        [b.value, a.value, a.value],
        [b.value],
        [],
        [first, a.value, second, structuredClone(a.value), first],
        [second, a.value, first, a.value, second],
        [identified, b.value, structuredClone(identified), identified],
      ];
      const observations = groups.map((rigs) => {
        const reference = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs });
        const answer = read(db, (context) => prepare(context).prepareClearance("assembly", { rigs }));
        assert.equal(answer.success, reference.success);
        if (!reference.success) {
          assert.ok(!answer.success);
          assert.equal(reference.errors.length, 3);
          assert.deepEqual(answer.errors, reference.errors);
        }
        assert.deepEqual(answer.warnings, reference.warnings);
        assert.deepEqual(answer.value.first, reference.value.first);
        assert.deepEqual(answer.value.rules, reference.value.rules);
        assert.deepEqual(answer.value.bodies, reference.value.bodies);
        return lookups.splice(0);
      });
      assert.deepEqual(observations, [
        ["execute", "execute"],
        [],
        ["reuse", "reuse"],
        ["reuse"],
        [],
        ["execute", "reuse", "execute", "reuse"],
        ["reuse", "reuse", "reuse", "reuse"],
        ["execute", "reuse"],
      ]);
    } finally {
      db.close();
    }
  });

  test("a prepared body borrows its surfaces once in each active record", () => {
    const session = open();
    const calls: string[] = [];
    const db = createDatabase({
      observe({ name, type }) {
        if (name === "stagingCompilation.lines" || name === "stagingCompilation.gaps")
          calls.push(`${type} ${name}`);
      },
    });
    try {
      const records = AutoMovieCompilerRecording.create({ registry: db });
      const loans = borrowSurfaces();
      const prepare = registerSurfaces(records)(loans.read);
      const { staging } = openStaging(session, 30);
      const body = prepare(staging).bodies[0]! as unknown as Required<AutoMovieKinematicsSurfacePreparing.ISurfaces>;
      const lines = AutoMovieKinematicsSurfacePreparing.lines(staging.bodies[0]!.rig);
      const gaps = AutoMovieKinematicsSurfacePreparing.gaps(staging.bodies[0]!.rig);
      const solve = records.record<string, number, never, never>({
        name: "test.surfaces",
        compute(current) {
          return loans.during(current, () => {
            const shapes = body.lines();
            const distances = body.gaps();
            assert.deepEqual(shapes.map(({ link }) => link), lines.map(({ link }) => link));
            assert.deepEqual(distances, gaps);
            assert.equal(body.lines(), shapes);
            assert.equal(body.gaps(), distances);
            return { success: true as const, value: shapes.length };
          });
        },
      });
      assert.deepEqual(calls, []);
      for (const key of ["left", "right", "left"]) {
        assert.equal(read(db, (context) => solve(context, key).value), lines.length);
        assert.throws(() => body.lines(), /outside a pose/);
        assert.throws(() => body.gaps(), /outside a pose/);
      }
      const names = ["stagingCompilation.lines", "stagingCompilation.gaps"];
      assert.deepEqual(calls, ["execute", "reuse"].flatMap((type) => names.map((name) => `${type} ${name}`)));
      const requests = [...db.store.records.values()].filter(({ query }) => query.name === "test.surfaces");
      assert.deepEqual(requests.map(({ lent }) => lent.map(({ query }) => query.name)), [names, names]);
    } finally {
      db.close();
      session.close();
    }
  });

  test("an inner pose returns the outer loans even when it throws", () => {
    const db = createDatabase();
    try {
      const loans = borrowSurfaces();
      const calls: IAutoMovieCompilerQueryContext[] = [];
      const ask = (context: IAutoMovieCompilerQueryContext) => {
        calls.push(context);
        return { context };
      };
      const nested = db.register<boolean, number, never>({
        name: "test.nested",
        execute(context, { input }) {
          return loans.during(context, () => {
            const first = loans.read(ask);
            assert.equal(first.context, context);
            assert.equal(loans.read(ask), first);
            if (input) throw new Error("interrupted");
            return { success: true as const, value: 1 };
          });
        },
      });
      read(db, (outer) => {
        loans.during(outer, () => {
          const first = loans.read(ask);
          assert.equal(first.context, outer);
          assert.equal(nested(outer, { input: false }).value, 1);
          assert.equal(loans.read(ask), first);
          assert.throws(() => nested(outer, { input: true }), /interrupted/);
          assert.equal(loans.read(ask), first);
          assert.equal(calls.length, 3);
          assert.equal(new Set(calls).size, 3);
        });
        assert.throws(() => loans.read(ask), /outside a pose/);
        loans.during(outer, () => assert.equal(loans.read(ask).context, outer));
        assert.equal(calls.length, 4);
      });
    } finally {
      db.close();
    }
  });

  test("a rig that had to be mended keeps its fault beside the sound one that it was mended to", (): void => {
    const sound = rigAt(1);
    const turned: IAutoMovieRig = {
      ...sound,
      joints: sound.joints!.map((joint) => (joint.id === "hinge"
        ? { ...joint, motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: 90, most: -90 }, rest: 0 }] } }
        : joint)),
    };
    const session = open();
    try {
      const [first, faulty] = session.ask((passes) => [sound, turned].map((rig) => passes.admitRig("arm", { rig, keep: ["left"] })));
      assert.ok(first!.success);
      assert.ok(!faulty!.success && faulty!.errors.length > 0);
    } finally {
      session.close();
    }
  });

  test("a rig is admitted once for the same kept links, in any order and from any line, and its surface once for all", (): void => {
    const session = open();
    try {
      const [none, both, same] = session.ask((passes) => [
        passes.admitRig("none", { rig: rigAt(1), keep: [] }),
        passes.admitRig("both", { rig: rigAt(1), keep: ["left", "right"] }),
        passes.admitRig("same", { rig: rigAt(99), keep: ["right", "left", "right"] }),
      ].map(({ value }): IAutoMovieResolvedRig => {
        assert.ok(value !== null);
        return value;
      }));
      assert.deepEqual(same, both);
      assert.ok(none!.links.length < both!.links.length);
      assert.deepEqual([session.count("execute", "canonicalRig"), session.count("execute", "rig")], [1, 2]);

      const rigs: readonly IAutoMovieResolvedRig[] = [none!, both!];
      const staging = { bodies: rigs.map((rig, index) => ({ id: `body-${index}`, rig })) } as unknown as IAutoMovieResolvedStaging;
      session.ask((passes) => {
        const bodies = passes.prepareSurfaces(staging).bodies as unknown as readonly Required<AutoMovieKinematicsSurfacePreparing.ISurfaces>[];
        assert.equal(session.count("execute", "canonicalLines"), 0);
        for (const [index, rig] of rigs.entries()) {
          const lines = AutoMovieKinematicsSurfacePreparing.lines(rig).map(({ link }) => link);
          assert.ok(lines.length > 0);
          assert.deepEqual(bodies[index]!.lines().map(({ link }) => link), lines);
          assert.deepEqual(bodies[index]!.gaps(), AutoMovieKinematicsSurfacePreparing.gaps(rig));
        }
      });
      assert.deepEqual([session.count("execute", "canonicalLines"), session.count("execute", "gaps")], [1, 1]);
    } finally {
      session.close();
    }
  });

  test("wraps one staging once per context across repeated prepareSurfaces calls (C-K)", (): void => {
    const session = open();
    try {
      const { staging } = openStaging(session, 30);
      let reads: number = 0;
      const bodies = staging.bodies;
      const tracked = Object.defineProperty({ ...staging }, "bodies", {
        enumerable: true,
        get() {
          ++reads;
          return bodies;
        },
      }) as IAutoMovieResolvedStaging;
      const other = { ...staging };
      session.ask((passes) => {
        const first = passes.prepareSurfaces(tracked);
        const afterFirst: number = reads;
        assert.ok(afterFirst > 0);
        const second = passes.prepareSurfaces(tracked);
        assert.equal(second, first);
        assert.equal(reads, afterFirst);
        const another = passes.prepareSurfaces(other);
        assert.notEqual(another, first);
      });
    } finally {
      session.close();
    }
  });

  test("poseFor detaches caller staging and buffers across consecutive solves and plays", (): void => {
    const session = open();
    try {
      const { staging: staging30 } = openStaging(session, 30);
      const { staging: staging45 } = openStaging(session, 45);
      const zero = { x: 0, y: 0, z: 0 };
      const mutableValues = Float64Array.of(0);
      const mutableRates = Float64Array.of(2);
      const mutableCosts = Float64Array.of(1);
      const mutableLeast = Float64Array.of(-1);
      const mutableMost = Float64Array.of(1);
      const baseProps = poseInput(staging30, mutableValues);
      const rateProps: AutoMovieKinematicsPoseSolve.IProps = {
        ...baseProps,
        part: {
          ...baseProps.part,
          statements: Int32Array.from(
            staging30.statements.flatMap(({ rank }, i) => (rank === null ? [] : [i])),
          ),
        },
        near: {
          bodies: [
            {
              ...baseProps.near.bodies[0]!,
              velocity: { linear: zero, angular: zero },
              rates: mutableRates,
            },
          ],
        },
        costs: mutableCosts,
        rates: { least: mutableLeast, most: mutableMost },
        rounds: 0,
      };

      session.ask((passes) => {
        const expectedFirst = AutoMovieKinematicsPoseSolve.solve(structuredClone(rateProps));
        const first = passes.solvePose("detach/0", rateProps);
        assert.deepEqual(first, expectedFirst);
        assert.ok(first.success);

        // Mutate caller-owned buffers in place before the second call in the same play.
        mutableRates[0] = -4;
        mutableLeast[0] = -2;
        mutableMost[0] = 2;
        const expectedAfterBufferEdit = AutoMovieKinematicsPoseSolve.solve(structuredClone(rateProps));
        const afterBufferEdit = passes.solvePose("detach/1", rateProps);
        assert.deepEqual(afterBufferEdit, expectedAfterBufferEdit);
        assert.notDeepEqual(afterBufferEdit.value.pose.bodies[0]!.rates, first.value.pose.bodies[0]!.rates);
        // Earlier returned answer remains intact after caller buffer mutations.
        assert.deepEqual(first, expectedFirst);

        // Switching staging / target angle / side / second / rounds invalidates cached preparation cleanly.
        const switched: AutoMovieKinematicsPoseSolve.IProps = {
          ...poseInput(staging45, Float64Array.of(10)),
          side: "right",
          second: 1,
          rounds: 20,
        };
        const expectedSwitched = AutoMovieKinematicsPoseSolve.solve(structuredClone(switched));
        const actualSwitched = passes.solvePose("detach/2", switched);
        assert.deepEqual(actualSwitched, expectedSwitched);

        // Invalid cost (0) must fail identically to fresh solve and not poison the subsequent valid solve.
        mutableCosts[0] = 0;
        const expectedBad = AutoMovieKinematicsPoseSolve.solve(structuredClone(rateProps));
        const actualBad = passes.solvePose("detach/3", rateProps);
        assert.equal(actualBad.success, false);
        assert.deepEqual(actualBad, expectedBad);

        mutableCosts[0] = 1;
        const expectedRecovered = AutoMovieKinematicsPoseSolve.solve(structuredClone(rateProps));
        const actualRecovered = passes.solvePose("detach/4", rateProps);
        assert.ok(actualRecovered.success);
        assert.deepEqual(actualRecovered, expectedRecovered);
      });

      // A separate session.ask play gets fresh detachment and matches fresh solve identically.
      const freshExpected = AutoMovieKinematicsPoseSolve.solve(structuredClone(rateProps));
      const nextPlay = session.ask((passes) => passes.solvePose("detach/next-play", rateProps));
      assert.deepEqual(nextPlay, freshExpected);
    } finally {
      session.close();
    }
  });

  const budgets = [[8, 0], [16, 0], [8, 16], [16, 16]] as const;
  test.each(budgets)("pose comparison stops before an unpaid staging read after %i repeated solves with %i bytes", (n, allowance) => {
    const trial = createJobTrial({}, "bounded");
    const session = open(undefined, trial);
    try {
      const staging = structuredClone(openStaging(session, 30).staging);
      const values = staging.bodies[0]!.start!.values;
      const rest = values[0]!;
      let reads = 0;
      session.ask((passes) => {
        for (let i = 0; i < n; ++i) {
          values[0] = i === n - 2 ? 1 : rest;
          const current = i % 2 ? structuredClone(staging) : staging;
          const input = poseInput(current, Float64Array.of(0));
          const expected = AutoMovieKinematicsPoseSolve.solve(structuredClone(input));
          const actual = passes.solvePose("compare/" + i, input);
          assert.ok(actual.success);
          assert.deepEqual(actual, expected);
        }
        const last = { ...staging, get cycles() { ++reads; return staging.cycles; } };
        // With one pair paid the first field is the first unpaid read.
        const first = Object.keys(staging)[0]! as keyof typeof staging;
        if (first !== "cycles")
          Object.defineProperty(last, first, { enumerable: true, get() { ++reads; return staging[first]; } });
        const before = session.count("execute", "pose");
        const { limits, spent } = trial.usage();
        const remaining = limits.traversed - spent.traversed;
        assert.ok(trial.debit("traversed", remaining - allowance));
        assert.throws(() => passes.solvePose("compare/refused", poseInput(last, Float64Array.of(0))), TrialExhausted);
        assert.equal(reads, 0);
        assert.equal(session.count("execute", "pose"), before);
        assert.equal(trial.usage().exceeded, "traversed");
      });
      assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
    } finally {
      session.close();
    }
  });

  test("poseFor prepares poseSurfaces once across N and 2N pose solves with rounds > 0 on the same staging", () => {
    for (const count of [8, 16] as const) {
      const session = open();
      try {
        const { staging } = openStaging(session, 30);
        const results = session.ask((passes) =>
          Array.from({ length: count }, (_, i) => {
            const props: AutoMovieKinematicsPoseSolve.IProps = {
              ...poseInput(staging, Float64Array.of(i)),
              rounds: 20,
            };
            return {
              actual: passes.solvePose(`walk/${i}`, props),
              expected: AutoMovieKinematicsPoseSolve.solve(props),
            };
          }),
        );
        for (const { actual, expected } of results) assert.deepEqual(actual, expected);
        assert.equal(session.count("execute", "pose"), count);
        // Same staging identity across all N / 2N pose solves prepares poseSurfaces exactly once.
        assert.equal(session.count("service", "poseSurfaces"), 1);

        // Positive control: a new staging object prepares poseSurfaces again.
        const freshStageProps: AutoMovieKinematicsPoseSolve.IProps = {
          ...poseInput({ ...staging }, Float64Array.of(0)),
          rounds: 20,
        };
        const afterNewStage = session.ask((passes) => passes.solvePose("walk/fresh", freshStageProps));
        assert.deepEqual(afterNewStage, AutoMovieKinematicsPoseSolve.solve(freshStageProps));
        assert.equal(session.count("service", "poseSurfaces"), 2);
      } finally {
        session.close();
      }
    }
  });

  test("a bounded trial stops each measured pass before further work and preserves the observe answer", () => {
    const stopped = (run: () => unknown, reason: string, stage: string): void => {
      assert.throws(run, (error: unknown) =>
        error instanceof TrialExhausted &&
        error.message === `The compiler trial stopped at ${reason}. Unresolved work includes ${stage}.`);
    };
    const flight = (speed: number): AutoMoviePhysicsFlight.IProps => ({
      body: {
        body: 0, mass: 1, solids: [],
        shape: [{
          second: 0, centre: origin.position, inner: origin.position,
          inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        }],
      },
      gravity: { x: 0, y: -9.81, z: 0 }, outside: null, interval: { start: 0, end: 1 / 60 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      start: { place: origin.position, attitude: still, velocity: { x: speed, y: 0, z: 0 }, turning: origin.position },
      wishes: [], solids: [],
    });
    {
      const trial = createJobTrial({ attempts: 1 }, "bounded");
      const session = open(undefined, trial);
      try {
        stopped(() => session.ask((passes) => passes.fly("arc", flight(1))), "attempts", "an engine calculation");
        assert.equal(trial.usage().exceeded, "attempts");
        assert.equal(trial.usage().stoppedAt, "an engine calculation");
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
      } finally {
        session.close();
      }
      const observed = createJobTrial({ attempts: 1 });
      const control = open(undefined, observed);
      try {
        const answer = control.ask((passes) => passes.fly("arc", flight(1)));
        assert.deepEqual(answer, AutoMoviePhysicsFlight.fly(flight(1)));
        assert.equal(observed.usage().exceeded, "attempts");
        assert.deepEqual([observed.usage().live, observed.usage().reserved], [0, 0]);
      } finally {
        control.close();
      }
    }
    {
      const rig = AutoMovieKinematicsRigAdmission.admit({ rig: createBlockRig({
        id: "block", half: { x: 0.5, y: 0.5, z: 0.5 }, mass: 1, sites: [],
      }) });
      assert.ok(rig.success);
      const input: AutoMoviePhysicsLooseSimulation.IProps = {
        bodies: [{ body: 0, rig: rig.value, loose: [], pieces: null, shape: [{
          second: 0, centre: origin.position, inner: origin.position,
          inertia: Float64Array.of(1 / 6, 1 / 6, 1 / 6, 0, 0, 0),
        }] }],
        interval: { start: 0, end: 1 / 60 }, gravity: { x: 0, y: -9.81, z: 0 }, most: 1e8,
        start: [{
          part: { body: 0, link: null, loose: null },
          places: Float64Array.of(0, 0, 0, 0, 0, 0, 1), speeds: Float64Array.of(1, 0, 0, 0, 0, 0),
          memory: new Float64Array(0), rest: null,
        }],
        tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
        led: [], holds: [], changes: [], laws: [], contacts: [],
      };
      const bytes = 13 * Float64Array.BYTES_PER_ELEMENT;
      const trial = createJobTrial({ live: bytes - 1 }, "bounded");
      const session = open(undefined, trial);
      try {
        stopped(() => session.ask((passes) => passes.simulateLoose("block", structuredClone(input))),
          "live", "an engine calculation");
        assert.equal(trial.usage().exceeded, "live");
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
      } finally {
        session.close();
      }
      const observed = createJobTrial({ live: bytes - 1 });
      const control = open(undefined, observed);
      try {
        const answer = control.ask((passes) => passes.simulateLoose("block", structuredClone(input)));
        assert.deepEqual(answer, AutoMoviePhysicsLooseSimulation.simulate(input));
        assert.equal(observed.usage().exceeded, "live");
        assert.equal(observed.usage().live, 0);
      } finally {
        control.close();
      }
    }
    {
      const trial = createJobTrial({ operations: 0 }, "bounded");
      const session = open(undefined, trial);
      try {
        stopped(() => session.ask((passes) => passes.layApproach("arm", approachInput(30))),
          "operations", "an engine calculation");
        assert.equal(trial.usage().exceeded, "operations");
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
      } finally {
        session.close();
      }
      const observed = createJobTrial({ operations: 0 });
      const control = open(undefined, observed);
      try {
        const answer = control.ask((passes) => passes.layApproach("arm", approachInput(30)));
        assert.deepEqual(answer, AutoMovieKinematicsApproachLaying.lay(approachInput(30)));
        assert.equal(observed.usage().exceeded, "operations");
      } finally {
        control.close();
      }
    }
    {
      const props = (): AutoMovieKinematicsPathLaying.IProps => ({
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        way: {
          type: "free",
          from: { at: { position: { x: 0, y: 0, z: 0 }, rotation: still }, along: null, bend: null, rate: null },
          to: { at: { position: { x: 1, y: 0, z: 0 }, rotation: still }, along: null, bend: null, rate: null },
          seconds: 1, leaves: null, arrives: null,
        },
      });
      const trial = createJobTrial({ operations: 0 }, "bounded");
      const session = open(undefined, trial);
      try {
        stopped(() => session.ask((passes) => passes.layWay("free", props())),
          "operations", "an engine calculation");
        assert.equal(trial.usage().exceeded, "operations");
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
      } finally {
        session.close();
      }
      const observed = createJobTrial({ operations: 0 });
      const control = open(undefined, observed);
      try {
        const answer = control.ask((passes) => passes.layWay("free", props()));
        assert.deepEqual(answer, AutoMovieKinematicsPathLaying.lay(props()));
        assert.equal(observed.usage().exceeded, "operations");
      } finally {
        control.close();
      }
    }
    {
      const reference = open();
      const trial = createJobTrial({ dependencies: 0 }, "bounded");
      const session = open(undefined, trial);
      const observed = createJobTrial({ dependencies: 0 });
      const observeSession = open(undefined, observed);
      try {
        const { staging } = openStaging(reference, 30);
        const prepared = reference.ask((passes) => passes.prepareClearance("arm", { rigs: [staging.bodies[0]!.rig] })).value;
        const question = (passes: ReturnType<ReturnType<typeof registerPasses>>) => {
          const { value: schedule } = passes.cutPhases({ staging, seconds: Float64Array.of(0, 2, 0, 2), missed: [] });
          return passes.measureClearances("arm", { staging, prepared, pieces: [], schedule, moving: [], later: [], last: null });
        };
        const expected = reference.ask(question);
        stopped(() => session.ask(question), "dependencies", "an engine calculation");
        assert.equal(trial.usage().exceeded, "dependencies");
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
        assert.deepEqual(observeSession.ask(question), expected);
        assert.equal(observed.usage().exceeded, "dependencies");
        assert.deepEqual([observed.usage().live, observed.usage().reserved], [0, 0]);
      } finally {
        session.close();
        observeSession.close();
        reference.close();
      }
    }
    {
      const reference = open();
      const trial = createJobTrial({ occurrences: 0 }, "bounded");
      const session = open(undefined, trial);
      const observed = createJobTrial({ occurrences: 0 });
      const observeSession = open(undefined, observed);
      try {
        const expected = openStaging(reference, 30);
        stopped(() => openStaging(session, 30), "occurrences", "a staging reading");
        assert.equal(trial.usage().exceeded, "occurrences");
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
        assert.deepEqual(openStaging(observeSession, 30).staging, expected.staging);
        assert.equal(observed.usage().exceeded, "occurrences");
      } finally {
        session.close();
        observeSession.close();
        reference.close();
      }
    }
    {
      const reference = open();
      const trial = createJobTrial({ operations: 0 }, "bounded");
      const session = open(undefined, trial);
      const observed = createJobTrial({ operations: 0 });
      const observeSession = open(undefined, observed);
      try {
        const { staging } = openStaging(reference, 30);
        const input = poseInput(staging, Float64Array.of(0));
        input.part.statements[0] = input.staging.statements.findIndex(({ statement }) => statement.type === "goal");
        const expected = AutoMovieKinematicsPoseSolve.solve(structuredClone(input));
        stopped(() => session.ask((passes) => passes.solvePose("hinge", structuredClone(input))),
          "operations", "an engine calculation");
        assert.equal(trial.usage().exceeded, "operations");
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
        assert.deepEqual(observeSession.ask((passes) => passes.solvePose("hinge", structuredClone(input))), expected);
        assert.equal(observed.usage().exceeded, "operations");
      } finally {
        session.close();
        observeSession.close();
        reference.close();
      }
    }
  });
});

test("flight proof callbacks retain receivers and terminal laws through release and refuse before work", () => {
  const calls: string[] = [];
  const zero = { terms: [0], rest: 0 };
  const wrench = { force: 2, moment: 0 };
  const gravity = { x: 0, y: -9.81, z: 0 };
  const terminal: AutoMoviePhysicsInfluencePreparing.IReader = {
    jumps: [], even: false, freeFrom: 2, evenFrom: 1,
    dissipative: true, buoyancy: 0, buoyancyGravity: gravity,
    limits: [], pushes: [],
    enclosure: {
      changes: { knots: [1], read() {
        assert.equal(this, terminal.enclosure!.changes);
        calls.push("changes");
        return { force: zero, moment: zero };
      } },
      varies: { knots: [1], read() {
        assert.equal(this, terminal.enclosure!.varies);
        calls.push("varies");
        return { ...wrench, driving: wrench };
      } },
    },
    size: {
      knots: [],
      most() { assert.equal(this, terminal.size); calls.push("most"); return 2; },
      range() { assert.equal(this, terminal.size); calls.push("range"); return [0, 2]; },
    },
    read() { calls.push("force"); },
    release() { assert.equal(this, terminal); calls.push("terminal"); return this; },
  };
  const source: AutoMoviePhysicsInfluencePreparing.IReader = {
    jumps: [1], even: false, limits: [],
    pushes: [{
      second: 1, statement: 3,
      read() { calls.push("push"); },
      enclosure() { assert.equal(this, source.pushes[0]); calls.push("impulse"); return wrench; },
    }],
    read() { calls.push("force"); },
    release() { assert.equal(this, source); calls.push("release"); return terminal; },
  };
  const state = new Float64Array(13);
  const out = new Float64Array(6);
  const pace = { speed: 1, turning: 0, acceleration: 0, twist: 0 };
  const apart = { place: 1, turn: 0, speed: 0, turning: 0 };
  const sample = (reader: AutoMoviePhysicsInfluencePreparing.IReader) => [
    () => reader.read(0, state, out),
    () => reader.pushes[0]!.read(state, out),
    () => reader.pushes[0]!.enclosure!(state, apart),
    () => reader.release(3),
  ];
  const proof = (reader: AutoMoviePhysicsInfluencePreparing.IReader) => [
    () => reader.enclosure!.changes.read(0, 1, state, state, { place: [1], turn: [0] }),
    () => reader.enclosure!.varies.read(0, 1, state, pace, apart),
    () => reader.size!.most(0, 1, state, pace),
    () => reader.size!.range!(0, 1, state, pace, apart),
  ];
  const trial = createJobTrial();
  const measured = measureFlightForces(source, trial);
  assert.equal(measured.pushes[0]!.enclosure!(state, apart), wrench);
  const after = measured.release(3);
  assert.equal(after.release(3), after);
  assert.deepEqual([after.freeFrom, after.evenFrom, after.dissipative, after.buoyancy, after.buoyancyGravity],
    [2, 1, true, 0, gravity]);
  for (const invoke of proof(after)) invoke();
  assert.deepEqual(calls, ["impulse", "release", "terminal", "changes", "varies", "most", "range"]);
  assert.equal(trial.usage().spent.operations, 7);
  calls.length = 0;
  for (const group of [sample, proof]) {
    const refused = measureFlightForces(group === sample ? source : terminal,
      createJobTrial({ operations: 0 }, "bounded"));
    for (const invoke of group(refused)) assert.throws(invoke, /measuring flight forces/);
  }
  assert.deepEqual(calls, []);
});

test.each([10, 20])("a free flight split by one impulse retains two arcs over %i seconds", (end) => {
  const trial = createJobTrial();
  const session = open(undefined, trial);
  const samples: number[] = [];
  const outside: AutoMoviePhysicsInfluencePreparing.IReader = {
    even: true, freeFrom: 0, jumps: [1], limits: [],
    pushes: [{
      statement: 1, second: 1,
      read(_state, out) { out.set([2, 0, 0, 0, 0, 0]); },
      varies: () => ({ force: 0, moment: 0 }),
    }],
    read(second, _state, out) { samples.push(second); out.fill(0); },
    release: () => outside,
  };
  const input: AutoMoviePhysicsFlight.IProps = {
    body: {
      body: 0, mass: 1, solids: [],
      shape: [{
        second: 0, centre: origin.position, inner: origin.position,
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
      }],
    },
    outside, gravity: origin.position, interval: { start: 0, end },
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    start: { place: origin.position, attitude: still, velocity: { x: 1, y: 0, z: 0 }, turning: origin.position },
    wishes: [], solids: [],
  };
  try {
    const actual = session.ask((passes) => passes.fly("impulse", input));
    assert.ok(actual.success);
    const calls = samples.splice(0);
    assert.deepEqual(actual, AutoMoviePhysicsFlight.fly(input));
    assert.deepEqual(calls, samples);
    const place = actual.value.pieces.place!;
    assert.deepEqual([...place.times], [0, 1, end]);
    const point = new Float64Array(3);
    for (const second of [end, 1, 0.5, 1.5]) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, "right", point);
      assert.ok(nclose(point[0]!, second + 2 * Math.max(0, second - 1), 1e-9));
    }
    assert.equal(trial.usage().live, 0);
  } finally {
    session.close();
  }
});

test("pure animation compilation keeps physics-only, clearance, surface and load records unregistered", () => {
  const executed: string[] = [];
  const database = createDatabase({
    observe({ type, name }) {
      if (type === "execute" || type === "reuse" || type === "service") executed.push(name);
    },
  });
  try {
    const records = AutoMovieCompilerRecording.create({ registry: database });
    const register = registerPasses(records);
    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "pure-anim",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [
        {
          id: "a",
          rig: { ...HINGED, links: HINGED.links.map((link) => ({ ...link, solids: [] })) },
          fixed: true,
          start: { in: { type: "world" }, place: origin },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "stop", at: { type: "second", second: 1 } },
        {
          type: "base",
          id: "turn",
          body: "a",
          pace: { type: "eased" },
          during: {
            type: "interval",
            from: { type: "instant", id: "start" },
            to: { type: "instant", id: "stop" },
          },
          keys: [
            { at: { type: "instant", id: "start" }, values: [{ of: "hinge", axis: "turn", value: 0 }] },
            { at: { type: "instant", id: "stop" }, values: [{ of: "hinge", axis: "turn", value: 30 }] },
          ],
        },
      ],
    };
    const played = read(database, (context) => {
      const passes = register(context);
      const built = AutoMovieKinematicsStagingPlaying.play({
        passes,
        staging,
        continues: null,
        rig: () => assert.fail("Inline rig."),
      });
      assert.ok(built.success);
      return AutoMovieKinematicsStagingPlaying.report(passes, built.value);
    });
    assert.equal(played.findings.length, 0);
    for (const absent of [
      "mass", "flight", "loose", "lag",
      "rigClearance", "clearanceBodies", "clearanceAssembly",
      "lines", "gaps", "canonicalLines", "canonicalLineList",
      "poseSurfaces", "loadReader",
    ]) {
      const fullName = `stagingCompilation.${absent}`;
      assert.equal(database.store.queries.has(fullName), false, `query ${fullName} should stay unregistered`);
      assert.equal(executed.includes(fullName), false, `event ${fullName} should not fire`);
    }
  } finally {
    database.close();
  }
});

test("poseFor reuses detached poseScope across alternating narrowed multi-actor scopes", () => {
  const session = open();
  try {
    const first = openStaging(session, 20).staging;
    const second = openStaging(session, 40).staging;
    session.ask((passes) => {
      for (let i = 0; i < 6; ++i) {
        const staging = i % 2 === 0 ? { ...first } : { ...second };
        const props = poseInput(staging, Float64Array.of(i));
        const actual = passes.solvePose(`alt/${i}`, props);
        assert.deepEqual(actual, AutoMovieKinematicsPoseSolve.solve(props));
      }
    });
    assert.equal(session.count("execute", "poseScope"), 2);
    assert.equal(session.count("reuse", "poseScope"), 0);
    assert.equal(session.count("execute", "pose"), 6);
  } finally {
    session.close();
  }
});
