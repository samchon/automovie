import type {
  IAutoMovieCompilerRecords,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { read } from "../test/read";
import { solveSteps } from "../test/solveSteps";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";

const location = { file: "lever.ts", line: 1, column: 1 };
const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Seconds at which each body is asked for an angle, and the angles in degrees. */
const LEVER: readonly (readonly [second: number, angle: number])[] = [[0, 0], [1, 20], [2, 40], [3, 10], [4, 30], [5, 60], [6, 50], [7, 0]];
const CHAIN: readonly (readonly [second: number, angle: number])[] = [[0, 0], [0.8, 15], [1.7, -20], [2.6, 5], [3.5, 30], [4.4, -10], [5.3, 25], [7, 0]];

/** Degrees by which two solutions of the same equations may differ, some thousand roundings of an angle. */
const ROUNDING: number = 1e-10;

/** Links of equal length in a row, each on a hinge at the end of the one before it. */
function createHinged(id: string, count: number, length: number): IAutoMovieRig {
  return {
    type: "rig", id, location,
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
    type: "staging", id: "two", location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "lever-7" },
    bodies: bodies.map(([rig, x]) => ({
      id: rig.id, location, rig, fixed: true,
      start: { in: { type: "world" }, place: { ...origin, position: { x, y: 1, z: 0 } } },
    })),
    statements: bodies.flatMap(([rig, , asked]) => asked.flatMap(([second, value]): IAutoMovieStaging["statements"] => {
      const id: string = `${rig.id}-${second}`;
      return [
        { type: "instant", id, location, at: { type: "second", second } },
        {
          type: "goal", id: `${id}-angle`, location, when: { type: "moment", at: { type: "instant", id } },
          aim: {
            type: "measure", measure: { type: "coordinate", coordinate: { body: rig.id, of: "hinge-0", axis: "turn" } },
            within: { least: value, most: value },
          },
        },
      ];
    })),
  };
}

/** A session that notes the units of each kind of computation as it computes them. */
function open(): {
  readonly compile: (staging: IAutoMovieStaging) => IAutoMovieStagingCompilation;
  readonly takeUnits: () => ReadonlyMap<string, readonly string[]>;
} {
  const db: IDatabase = createDatabase();
  const units: Map<string, Set<string>> = new Map();
  const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
  const compile: AutoMovieCompilerStagingCompilation.ICompile = AutoMovieCompilerStagingCompilation.install({
    records: {
      record: (definition) => records.record({
        ...definition,
        compute(context, input) {
          const unit: string | undefined = definition.identity?.(input);
          if (unit !== undefined)
            units.set(definition.name, (units.get(definition.name) ?? new Set()).add(unit));
          return definition.compute(context, input);
        },
      }),
    },
    rig: () => assert.fail("Every body states its rig in place."),
  });
  return {
    compile(staging) {
      const compiled: ReturnType<typeof compile> = read(db, (context) => compile(context, { staging }));
      assert.ok(compiled.success);
      return compiled.value;
    },
    takeUnits() {
      const taken: ReadonlyMap<string, readonly string[]> = new Map([...units].map(([kind, all]) => [kind, [...all]]));
      units.clear();
      return taken;
    },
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
  });

  test("gives what a new session gives, and going back gives the first motion", (): void => {
    const session: ReturnType<typeof open> = open();
    const first: IAutoMovieStagingCompilation = session.compile(createStaging(30));
    assert.deepEqual(session.compile(createStaging(35)), open().compile(createStaging(35)));
    assert.deepEqual(session.compile(createStaging(30)), first);
  });

  test("solves one pose of all again, since a pose takes only what holds at its moment", (): void => {
    const session: ReturnType<typeof open> = open();
    session.compile(createStaging(30));
    // A second has the name of the first moment that comes then. Both ends belong to the staging itself.
    const isAt = (unit: string, body: "lever" | "chain", second: number): boolean =>
      new RegExp(`${body}-${second}\\b`).test(unit) && unit.endsWith(`/${body}`);
    // Kinds of work that have a unit for each body at each second that it is asked for.
    const kinds: readonly string[] = [...session.takeUnits()].filter(([, units]) =>
      ([["lever", LEVER], ["chain", CHAIN]] as const).every(([body, asked]) =>
        asked.slice(1, -1).every(([second]) => units.some((unit) => isAt(unit, body, second))))).map(([kind]) => kind);
    assert.ok(kinds.length > 0);
    session.compile(createStaging(35));
    const again: ReadonlyMap<string, readonly string[]> = session.takeUnits();
    const units: readonly (readonly string[])[] = kinds.map((kind) => again.get(kind) ?? []);
    assert.ok(units.some((one) => one.length === 1 && isAt(one[0]!, "lever", 4)), JSON.stringify(units));
  });
});
