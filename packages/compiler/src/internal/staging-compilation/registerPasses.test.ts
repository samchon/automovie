import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsApproachLaying,
  AutoMovieKinematicsBaseChecking as Checking,
  AutoMovieKinematicsBaseLaying,
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsPoseSolve,
  AutoMovieKinematicsReach,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingOpening,
  AutoMovieKinematicsSurfacePreparing,
} from "@automovie/kinematics";
import { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceProof } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { freezePlain } from "../records/freezePlain";
import { readStaging } from "../staging/readStaging";
import { query } from "../test/query";
import { read } from "../test/read";
import { createBlockRig } from "../test/trial/createBlockRig";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";
import { watchStaging } from "../test/watchStaging";
import { borrowSurfaces } from "./borrowSurfaces";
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
function open(onRead?: () => void) {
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
  });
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
      const base = Checking.prepare({ staging, reads, schedule });
      const visits: number[] = [];
      const prepared: Checking.IPrepared = {
        ...base,
        parts: (props, rig, statement) => base.parts(props,
          (body) => { visits.push(-1 - body); return rig(body); },
          (number) => { visits.push(number); return statement(number); }),
      };
      const movement = session.ask((passes) => passes.layBase("arm", { staging, schedule, carried: [] }));
      assert.ok(movement.success && movement.value.length > 0);
      for (const pieces of [[], movement.value]) {
        const input: Checking.IProps = {
          staging, reads, schedule, masses: [], pieces, wanted: [], clearances: [],
          interval: { start: 0, end: 2 }, last: null,
        };
        const cold = Checking.check(input);
        assert.ok(cold.success);
        let last: Checking.ILast | null = null;
        for (let request = 0; request < 2; ++request)
          session.ask((passes) => {
            for (let round = 0; round < 3; ++round) {
              const result: ReturnType<typeof passes.checkBase> = passes.checkBase("arm", { ...input, prepared, last });
              assert.ok(result.success);
              assert.deepEqual(result.value, cold.value);
              assert.deepEqual(visits.splice(0), round === 0 ? [-1, 0, 1, 2] : []);
              const checked: Checking.IChecked = round === 1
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
      const identified = { ...first, digest: Plain.digestPlainContent(first.rig) };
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
});
