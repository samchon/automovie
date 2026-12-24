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
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";

const location = { file: "lever.ts", line: 1, column: 1 };
const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Seconds at which each body is asked for an angle, and the angles in degrees. */
const LEVER: readonly (readonly [second: number, angle: number])[] = [[0, 0], [1, 20], [2, 40], [3, 10], [4, 30], [5, 60], [6, 50], [7, 0]];
const CHAIN: readonly (readonly [second: number, angle: number])[] = [[0, 0], [0.8, 15], [1.7, -20], [2.6, 5], [3.5, 30], [4.4, -10], [5.3, 25], [7, 0]];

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

/** A session that notes each pose that it solves by the name of its second and by its body. */
function open(): {
  readonly compile: (staging: IAutoMovieStaging) => IAutoMovieStagingCompilation;
  readonly takePoses: () => readonly string[];
} {
  const db: IDatabase = createDatabase();
  const poses: Set<string> = new Set();
  const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
  const compile: AutoMovieCompilerStagingCompilation.ICompile = AutoMovieCompilerStagingCompilation.install({
    records: {
      record: (definition) => records.record({
        ...definition,
        compute(context, input) {
          if (definition.name === "stagingCompilation.pose") {
            const unit: readonly string[] = definition.identity!(input).split("/");
            poses.add(`${unit[1]} ${unit.at(-1)}`);
          }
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
    takePoses() {
      const taken: readonly string[] = [...poses];
      poses.clear();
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
  test("reaches the angle and leaves everything beyond its two neighbours as it was, to the last bit", (): void => {
    const session: ReturnType<typeof open> = open();
    const first: IAutoMovieStagedMotion = session.compile(createStaging(30)).motion;
    const second: IAutoMovieStagedMotion = session.compile(createStaging(35)).motion;
    assert.ok(Math.abs(readAngle(first, "lever")(4) - 30) <= 0.1);
    assert.ok(Math.abs(readAngle(second, "lever")(4) - 35) <= 0.1);
    for (const body of ["lever", "chain"] as const) {
      const [before, after]: readonly ReturnType<typeof readAngle>[] = [first, second].map((motion) => readAngle(motion, body));
      for (let i: number = 0; i <= 700; ++i) {
        // An interval takes its rates from the neighbours, so an edit at 4 s ends at 2 s and at 6 s.
        const at: number = i / 100;
        if (body === "chain" || at <= 2 || at >= 6) assert.equal(after!(at), before!(at), `${body} at ${at} s`);
      }
    }
  });

  test("gives what a new session gives, and going back gives the first motion", (): void => {
    const session: ReturnType<typeof open> = open();
    const first: IAutoMovieStagingCompilation = session.compile(createStaging(30));
    assert.deepEqual(session.compile(createStaging(35)), open().compile(createStaging(35)));
    assert.deepEqual(session.compile(createStaging(30)), first);
  });

  test("waits for a pose that takes only what holds at its moment: one pose of all is solved again", (): void => {
    const session: ReturnType<typeof open> = open();
    session.compile(createStaging(30));
    const all: readonly string[] = session.takePoses();
    // A second has the name of the first moment that comes then. Both ends belong to the staging itself.
    const isAt = (pose: string, body: "lever" | "chain", second: number): boolean => new RegExp(`${body}-${second}\\b`).test(pose) && pose.endsWith(` ${body}`);
    for (const [body, asked] of [["lever", LEVER], ["chain", CHAIN]] as const)
      for (const [second] of asked.slice(1, -1)) assert.ok(all.some((pose) => isAt(pose, body, second)), `No pose of the ${body} at ${second} s`);
    session.compile(createStaging(35));
    const again: readonly string[] = session.takePoses();
    assert.ok(again.length === 1 && isAt(again[0]!, "lever", 4), again.join());
  });
});
