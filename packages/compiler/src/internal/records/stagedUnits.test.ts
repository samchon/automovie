import type {
  IAutoMovieCompilerRecords,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingScalar,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerMotionStoring } from "../../services/AutoMovieCompilerMotionStoring";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { box } from "../test/box";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { solveSteps } from "../test/solveSteps";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";

const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Seconds at which each body is asked for an angle, and the angles in degrees. */
const LEVER: readonly (readonly [second: number, angle: number])[] = [[0, 0], [1, 20], [2, 40], [3, 10], [4, 30], [5, 60], [6, 50], [7, 0]];
const CHAIN: readonly (readonly [second: number, angle: number])[] = [[0, 0], [0.8, 15], [1.7, -20], [2.6, 5], [3.5, 30], [4.4, -10], [5.3, 25], [7, 0]];

/** Degrees by which two solutions of the same equations may differ, some thousand roundings of an angle. */
const ROUNDING: number = 1e-10;

/** Links of equal length in a row, each on a hinge at the end of the one before it. */
function createHinged(id: string, count: number, length: number): IAutoMovieRig {
  return {
    type: "rig", id,
    links: Array.from({ length: count + 1 }, (_, i) => ({
      id: `link-${i}`, solids: [],
      mass: i === 0 ? null : {
        mass: 2, centre: { x: length / 2, y: 0, z: 0 },
        moments: { x: 0.001, y: length ** 2 / 6, z: length ** 2 / 6 }, products: { x: 0, y: 0, z: 0 },
      },
    })),
    joints: Array.from({ length: count }, (_, i) => ({
      id: `hinge-${i}`, parent: `link-${i}`, child: `link-${i + 1}`,
      frame: { ...origin, position: { x: i === 0 ? 0 : length, y: 0, z: 0 } },
      motion: {
        type: "axes",
        axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
      },
    })),
  };
}

/** A lever of 0.6 m and a chain of five links that share nothing. The lever has `angle` degrees at 4 s. */
function createStaging(angle: number): IAutoMovieStaging {
  const bodies: readonly (readonly [rig: IAutoMovieRig, x: number, asked: typeof LEVER])[] = [
    [createHinged("lever", 1, 0.6), 0, LEVER.map(([second, value]) => [second, second === 4 ? angle : value])],
    [createHinged("chain", 4, 0.25), 5, CHAIN],
  ];
  return {
    type: "staging", id: "two", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "lever-7" },
    bodies: bodies.map(([rig, x]) => ({
      id: rig.id, rig, fixed: true,
      start: { in: { type: "world" }, place: { ...origin, position: { x, y: 1, z: 0 } } },
    })),
    statements: bodies.flatMap(([rig, , asked]) => asked.flatMap(([second, value]): IAutoMovieStaging["statements"] => {
      const id: string = `${rig.id}-${second}`;
      return [
        { type: "instant", id, at: { type: "second", second } },
        {
          type: "goal", id: `${id}-angle`, when: { type: "moment", at: { type: "instant", id } },
          aim: {
            type: "measure", measure: { type: "coordinate", coordinate: { body: rig.id, of: "hinge-0", axis: "turn" } },
            within: { least: value, most: value },
          },
        },
      ];
    })),
  };
}

/** A session that notes exact multiplicity of every computed unit and observed work event. */
function open(): {
  readonly compile: (staging: IAutoMovieStaging) => IAutoMovieStagingCompilation;
  readonly request: (staging: IAutoMovieStaging) => ReturnType<AutoMovieCompilerStagingCompilation.ICompile>;
  readonly takeUnits: () => ReadonlyMap<string, readonly string[]>;
  readonly takeCounts: () => ReadonlyMap<string, number>;
  readonly takeObserved: () => {
    readonly execute: ReadonlyMap<string, number>;
    readonly reuse: ReadonlyMap<string, number>;
  };
  readonly close: () => void;
} {
  const executed: Map<string, number> = new Map();
  const reused: Map<string, number> = new Map();
  const bump = (map: Map<string, number>, key: string): void => {
    map.set(key, (map.get(key) ?? 0) + 1);
  };
  const db: IDatabase = createDatabase({
    observe(event) {
      if (event.type === "execute") bump(executed, event.name);
      if (event.type === "reuse") bump(reused, event.name);
    },
  });
  const units: Map<string, string[]> = new Map();
  const counts: Map<string, number> = new Map();
  const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
  const compile: AutoMovieCompilerStagingCompilation.ICompile = AutoMovieCompilerStagingCompilation.install({
    records: {
      record: (definition) => records.record({
        ...definition,
        compute(context, input) {
          bump(counts, definition.name);
          const unit: string | undefined = definition.identity?.(input);
          if (unit !== undefined) {
            const list = units.get(definition.name) ?? [];
            list.push(unit);
            units.set(definition.name, list);
          }
          return definition.compute(context, input);
        },
      }),
    },
    rig: () => assert.fail("Every body states its rig in place."),
  });
  const request = (staging: IAutoMovieStaging): ReturnType<typeof compile> =>
    read(db, (context) => compile(context, { staging }));
  return {
    request,
    compile(staging) {
      const compiled: ReturnType<typeof compile> = request(staging);
      assert.ok(compiled.success);
      return compiled.value;
    },
    takeUnits() {
      const taken: ReadonlyMap<string, readonly string[]> = new Map([...units].map(([kind, all]) => [kind, [...all]]));
      units.clear();
      return taken;
    },
    takeCounts() {
      const taken: ReadonlyMap<string, number> = new Map(counts);
      counts.clear();
      return taken;
    },
    takeObserved() {
      const out = { execute: new Map(executed), reuse: new Map(reused) };
      executed.clear();
      reused.clear();
      return out;
    },
    close: () => db.close(),
  };
}

/** The angle of the first hinge of one of the two bodies. */
function readAngle(motion: IAutoMovieStagedMotion, body: "lever" | "chain"): (second: number) => number {
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  const number: number = motion.bodies.findIndex(({ id }) => id === body);
  return (second) => {
    const there = player.value.read({ second }).bodies[number];
    assert.ok(there?.type === "present");
    return there.values[0]!;
  };
}

describe("An edit of one angle in a staging of two bodies that share nothing", (): void => {
  test("leaves the other body as it was, to the last bit, and reaches the gaps beyond both neighbours by no more than the joined steps pass on", (): void => {
    const session: ReturnType<typeof open> = open();
    try {
      const first: IAutoMovieStagedMotion = session.compile(createStaging(30)).motion;
      const second: IAutoMovieStagedMotion = session.compile(createStaging(35)).motion;
      assert.ok(Math.abs(readAngle(first, "lever")(4) - 30) <= 0.1);
      assert.ok(Math.abs(readAngle(second, "lever")(4) - 35) <= 0.1);
      // How far the movements to both neighbours give way so that their keys are still met, from the equations alone.
      const [was, is]: readonly ReturnType<typeof solveSteps>[] = [30, 35].map((angle) => solveSteps(LEVER.map(([at, value]) => (at === 4 ? angle : value))));
      const mostIn = (gap: number): number =>
        Math.max(...Array.from({ length: 1001 }, (_, i) => Math.abs(is!(gap + i / 1000) - was!(gap + i / 1000))));
      for (const body of ["lever", "chain"] as const) {
        const mosts: readonly number[] = LEVER.slice(1).map((_, gap) => mostIn(gap));
        const [before, after]: readonly ReturnType<typeof readAngle>[] = [first, second].map((motion) => readAngle(motion, body));
        for (let i: number = 0; i <= 700; ++i) {
          const at: number = i / 100;
          if (body === "chain") assert.equal(after!(at), before!(at), `${body} at ${at} s`);
          else if (at <= 2 || at >= 6) {
            const changed: number = Math.abs(after!(at) - before!(at));
            const most: number = mosts[at <= 2 ? Math.max(0, Math.ceil(at) - 1) : Math.min(6, Math.floor(at))]!;
            assert.ok(changed <= most + ROUNDING, `${body} at ${at} s by ${changed}, not ${most}`);
          }
        }
      }
    } finally {
      session.close();
    }
  });

  test("gives what a new session gives, and going back gives the first motion and identical stored bytes", (): void => {
    const session: ReturnType<typeof open> = open();
    const freshEdited: ReturnType<typeof open> = open();
    const freshReverted: ReturnType<typeof open> = open();
    try {
      const first: IAutoMovieStagingCompilation = session.compile(createStaging(30));
      const edited: IAutoMovieStagingCompilation = session.compile(createStaging(35));
      const coldEdited: IAutoMovieStagingCompilation = freshEdited.compile(createStaging(35));
      assert.deepEqual(edited, coldEdited);
      const reverted: IAutoMovieStagingCompilation = session.compile(createStaging(30));
      const coldReverted: IAutoMovieStagingCompilation = freshReverted.compile(createStaging(30));
      assert.deepEqual(reverted, first);
      assert.deepEqual(reverted, coldReverted);
      const storedEdited = AutoMovieCompilerMotionStoring.store({ compilation: edited, identity: "s" });
      const storedColdEdited = AutoMovieCompilerMotionStoring.store({ compilation: coldEdited, identity: "s" });
      assert.ok(storedEdited.success && storedColdEdited.success);
      assert.deepEqual(storedEdited.value, storedColdEdited.value);
    } finally {
      session.close();
      freshEdited.close();
      freshReverted.close();
    }
  });

  test("solves one pose of all again, since a pose takes only what holds at its moment", (): void => {
    const session: ReturnType<typeof open> = open();
    try {
      session.compile(createStaging(30));
      // A second has the name of the first moment that comes then. Both ends belong to the staging itself.
      const isAt = (unit: string, body: "lever" | "chain", second: number): boolean =>
        new RegExp(`${body}-${second}\\b`).test(unit) && unit.endsWith(`/${body}`);
      const coldUnits = session.takeUnits();
      const coldCounts = session.takeCounts();
      session.takeObserved();
      // Kinds of work that have a unit for each body at each second that it is asked for.
      const kinds: readonly string[] = [...coldUnits].filter(([, units]) =>
        ([["lever", LEVER], ["chain", CHAIN]] as const).every(([body, asked]) =>
          asked.slice(1, -1).every(([second]) => units.some((unit) => isAt(unit, body, second))))).map(([kind]) => kind);
      const coldPoses = coldUnits.get("stagingCompilation.pose") ?? [];
      const moments: number = LEVER.length + CHAIN.length;
      assert.ok(kinds.length > 0, JSON.stringify(coldPoses));
      assert.ok(kinds.includes("stagingCompilation.pose"));
      assert.equal(coldCounts.get("stagingCompilation.pose"), moments);
      assert.equal(new Set(coldPoses).size, moments);
      assert.equal(coldPoses.filter((unit) => unit.endsWith("/lever")).length, LEVER.length);
      assert.equal(coldPoses.filter((unit) => unit.endsWith("/chain")).length, CHAIN.length);

      session.compile(createStaging(35));
      const again: ReadonlyMap<string, readonly string[]> = session.takeUnits();
      const counts = session.takeCounts();
      const observed = session.takeObserved();
      const units: readonly (readonly string[])[] = kinds.map((kind) => again.get(kind) ?? []);
      assert.ok(units.some((one) => one.length === 1 && isAt(one[0]!, "lever", 4)), JSON.stringify(units));
      // Exact multiplicity: 1 pose execute at lever-4/lever, 0 chain pose/approach computes,
      // positive reuse on unchanged poses, and 0 rig/clearance rebuilds.
      const poseAgain = again.get("stagingCompilation.pose") ?? [];
      assert.equal(poseAgain.length, 1);
      assert.ok(isAt(poseAgain[0]!, "lever", 4));
      assert.equal(poseAgain.some((unit) => unit.endsWith("/chain")), false);
      assert.equal((again.get("stagingCompilation.approach") ?? []).some((unit) => unit.endsWith("/chain")), false);
      assert.ok((observed.reuse.get("stagingCompilation.pose") ?? 0) > 0);
      assert.equal(observed.reuse.get("stagingCompilation.pose"), moments - 1);
      assert.equal(counts.get("stagingCompilation.canonicalRig") ?? 0, 0);
      assert.equal(counts.get("stagingCompilation.rig") ?? 0, 0);
      assert.equal(counts.get("stagingCompilation.rigClearance") ?? 0, 0);

      // Unchanged repeat executes 0 pose or approach solves.
      session.compile(createStaging(35));
      const repeatCounts = session.takeCounts();
      assert.equal(repeatCounts.get("stagingCompilation.pose") ?? 0, 0);
      assert.equal(repeatCounts.get("stagingCompilation.approach") ?? 0, 0);
    } finally {
      session.close();
    }
  });

  for (const freedom of ["implicit", "explicit"] as const)
    for (const bound of ["fixed", "keyed"] as const)
      test(`retiming one moment with ${freedom} freedoms solves only a time-dependent pose (${bound})`, (): void => {
        const source: IAutoMovieStaging = createStaging(40);
        const angle: IAutoMovieStagingScalar = bound === "fixed"
          ? 40
          : {
              keys: [
                { at: { type: "instant", id: "lever-0" }, value: 0, rate: 10 },
                { at: { type: "instant", id: "lever-7" }, value: 70, rate: 10 },
              ],
            };
        const at = (second: number): IAutoMovieStaging => ({
          ...source,
          statements: source.statements.map((statement) => {
            if (statement.type === "instant" && statement.id === "lever-4")
              return { ...statement, at: { type: "second", second } };
            if (statement.type !== "goal" || statement.id !== "lever-4-angle") return statement;
            assert.ok(statement.aim.type === "measure" && statement.aim.measure.type === "coordinate");
            return {
              ...statement,
              ...(freedom === "explicit" ? { by: [statement.aim.measure.coordinate] } : {}),
              aim: { ...statement.aim, within: { least: angle, most: angle } },
            };
          }),
        });
        const session: ReturnType<typeof open> = open();
        const fresh: ReturnType<typeof open> = open();
        try {
          const pose: string = "stagingCompilation.pose";
          const before = session.request(at(4));
          const cold: number = session.takeCounts().get(pose) ?? 0;
          session.takeObserved();
          const edited = session.request(at(4.25));
          const after: number = session.takeCounts().get(pose) ?? 0;
          const reused: number = session.takeObserved().reuse.get(pose) ?? 0;
          assert.deepEqual(edited, fresh.request(at(4.25)));
          assert.deepEqual(session.request(at(4.25)), edited);
          assert.equal(session.takeCounts().get(pose) ?? 0, 0);
          assert.deepEqual(session.request(at(4)), before);
          assert.ok(before.success && edited.success);
          const wanted: number = bound === "fixed" ? 40 : 42.5;
          assert.ok(Math.abs(readAngle(before.value.motion, "lever")(4) - 40) <= source.tolerance.angle);
          assert.ok(Math.abs(readAngle(edited.value.motion, "lever")(4.25) - wanted) <= source.tolerance.angle);
          const changed: number = bound === "fixed" ? 0 : 1;
          const moments: number = LEVER.length + CHAIN.length;
          assert.deepEqual({ cold, after, reused }, { cold: moments, after: changed, reused: moments - changed });
        } finally {
          session.close();
          fresh.close();
        }
      });

  test("fixed diamond query graph verifies one leaf per revision and performs 0 work on unrelated lower-durability edits", (): void => {
    const verified: string[] = [];
    const executed: string[] = [];
    const db = createDatabase({
      observe(event) {
        if (event.type === "verify") verified.push(event.name);
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const leaf = query(db, "leaf", (context) => {
        const shape = context.member("model", "box")?.child("parts")?.child(0)?.child("shape")?.value;
        return shape?.type === "box" && typeof shape.width === "number" ? shape.width : 0;
      });
      const left = query(db, "left", (context) => leaf(context, "") + 1);
      const right = query(db, "right", (context) => leaf(context, "") * 2);
      const top = query(db, "top", (context) => left(context, "") + right(context, ""));
      assert.ok(db.submit("", [box(3), sequence("s", "v1")]).success);
      assert.equal(read(db, (context) => top(context, "")), 10);
      verified.length = 0;
      executed.length = 0;

      // Unrelated volatile sequence edit causes 0 verifies and 0 executes on the high-durability diamond.
      assert.ok(db.submit("", { update: [sequence("s", "v2")] }).success);
      assert.equal(read(db, (context) => top(context, "")), 10);
      assert.deepEqual(verified, []);
      assert.deepEqual(executed, []);

      // Editing the model verifies `leaf` once and recomputes the diamond in Salsa order
      // (`top` stops verifying on first changed edge `left`, begins executing, then calls `right`).
      assert.ok(db.submit("", { update: [box(4)] }).success);
      assert.equal(read(db, (context) => top(context, "")), 13);
      assert.equal(verified.filter((name) => name === "leaf").length, 1);
      assert.deepEqual(executed, ["leaf", "left", "top", "right"]);
    } finally {
      db.close();
    }
  });
});
