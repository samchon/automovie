import type {
  IAutoMovieCompilerRecords,
  IAutoMovieCoordinateReference,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingMeasure,
  IAutoMovieStagingScalar,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { registerStaging } from "../staging-compilation/registerStaging";
import { read } from "../test/read";
import { solveSteps } from "../test/solveSteps";
import type { IDatabase } from "./IDatabase";
import type { IFrame } from "./IFrame";
import { createDatabase } from "./createDatabase";

const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

type Asked = readonly (readonly [second: number, angle: number])[];

/** Seconds at which each body is asked for an angle, and the angles in degrees. */
const LEVER: Asked = [[0, 0], [1, 20], [2, 40], [3, 10], [4, 30], [5, 60], [6, 50], [7, 0]];
const CHAIN: Asked = [[0, 0], [0.8, 15], [1.7, -20], [2.6, 5], [3.5, 30], [4.4, -10], [5.3, 25], [7, 0]];

/** Both ends and one moment between them, which is all that the count of the solves needs. */
const FEW: readonly [lever: Asked, chain: Asked] = [[[0, 0], [4, 30], [7, 0]], [[0, 0], [3.5, 30], [7, 0]]];

/**
 * How many different angles each body is asked for. A pose that is asked again takes the answer that the
 * same hinge got before, so both ends of a body are one solve.
 */
const [LEVER_POSES, CHAIN_POSES]: readonly number[] = FEW.map((asked) => new Set(asked.map(([, angle]) => angle)).size);

/** Degrees by which two solutions of the same equations may differ, some thousand roundings of an angle. */
const ROUNDING: number = 1e-10;

const POSE: string = "stagingCompilation.pose";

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

/** The first hinge of a body. */
const hingeOf = (body: string): IAutoMovieCoordinateReference => ({ body, of: "hinge-0", axis: "turn" });

/** The angle of the first hinge as the value of its joint. */
const byJoint = (body: string): IAutoMovieStagingMeasure => ({ type: "coordinate", coordinate: hingeOf(body) });

/** The same angle as the one between both links, which only the solve of a pose turns into the value of the joint. */
const byLinks = (body: string): IAutoMovieStagingMeasure => ({
  type: "angle", a: { type: "body", body, frame: "link-0" }, axisA: { x: 1, y: 0, z: 0 },
  b: { type: "body", body, frame: "link-1" }, axisB: { x: 1, y: 0, z: 0 }, about: { x: 0, y: 0, z: 1 },
});

/** The staging whose poses are counted. */
const createFew = (angle: number): IAutoMovieStaging => createStaging(angle, FEW, byLinks);

/** A lever of 0.6 m and a chain of five links that share nothing. The lever has `angle` degrees at 4 s. */
function createStaging(
  angle: number,
  [lever, chain]: readonly [Asked, Asked] = [LEVER, CHAIN],
  measureOf: (body: string) => IAutoMovieStagingMeasure = byJoint,
): IAutoMovieStaging {
  const bodies: readonly (readonly [rig: IAutoMovieRig, x: number, asked: Asked])[] = [
    [createHinged("lever", 1, 0.6), 0, lever.map(([second, value]) => [second, second === 4 ? angle : value])],
    [createHinged("chain", 4, 0.25), 5, chain],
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
          aim: { type: "measure", measure: measureOf(rig.id), within: { least: value, most: value } },
        },
      ];
    })),
  };
}

/** What a session did since it was asked last. */
interface IWork {
  /** Units that a kind of work computed, each as often as it did. One without units counts as "". */
  readonly computed: (name: string) => readonly string[];

  /** How often a kind of work took an answer that it had. */
  readonly reused: (name: string) => number;
}

function open(inspected?: Set<object>, completed?: (frame: IFrame) => void): {
  readonly db: IDatabase;
  readonly compile: (staging: IAutoMovieStaging) => IAutoMovieStagedMotion;
  readonly take: () => IWork;
  readonly close: () => void;
} {
  let reused: string[] = [];
  let computed: { readonly name: string; readonly unit: string }[] = [];
  const db: IDatabase = createDatabase({
    observe: ({ type, name }) => {
      if (type === "reuse") reused.push(name);
    },
  });
  const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
  const compile: AutoMovieCompilerStagingCompilation.ICompile = AutoMovieCompilerStagingCompilation.install({
    records: {
      record: (definition) => {
        const measured: typeof definition = {
          ...definition,
          compute(context, input, before) {
            computed.push({ name: definition.name, unit: definition.identity?.(input) ?? "" });
            const answer = definition.compute(context, input, before);
            completed?.(db.seen(context) as IFrame);
            return answer;
          },
        };
        const ask = records.record(measured);
        if (!inspected || definition.name !== "stagingCompilation.canonicalRig") return ask;
        // Only count admission. Later queries can index shared subtrees when
        // they encode the admitted rig inside a larger input.
        return (context, input) => {
          const { kept } = db.store;
          const has = kept.has;
          kept.has = (item) => {
            inspected.add(item);
            return has.call(kept, item);
          };
          try {
            return ask(context, input);
          } finally {
            kept.has = has;
          }
        };
      },
    },
    rig: () => assert.fail("Every body states its rig in place."),
  });
  return {
    db,
    compile(staging) {
      const compiled: ReturnType<typeof compile> = read(db, (context) => compile(context, { staging }));
      assert.ok(compiled.success);
      return compiled.value.motion;
    },
    take() {
      const [before, after] = [computed, reused];
      [computed, reused] = [[], []];
      return {
        computed: (name) => before.filter((one) => one.name === name).map(({ unit }) => unit),
        reused: (name) => after.filter((one) => one === name).length,
      };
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
  test.each([1, 3])("keeps the untouched chain through %i unreadable editions", (count) => {
    const start = () => {
      const db = createDatabase();
      const records = AutoMovieCompilerRecording.create({ registry: db });
      let chain = 0;
      const { motion } = registerStaging({
        records: {
          record: (definition) => {
            const measured: typeof definition = {
              ...definition,
              compute(context, input, before) {
                if (definition.name === POSE && definition.identity?.(input).endsWith("/chain")) ++chain;
                return definition.compute(context, input, before);
              },
            };
            return records.record(measured);
          },
        },
        rig: () => assert.fail("Every body states its rig in place."),
      });
      return {
        close: () => db.close(),
        ask(staging: IAutoMovieStaging) {
          assert.ok(db.submit("", [staging]).success);
          chain = 0;
          const result = read(db, (context) => motion(context, { id: "two", scope: [], continues: null }));
          return { result, chain };
        },
      };
    };
    const session = start();
    try {
      assert.ok(session.ask(createFew(30)).result.success);
      for (let i = 0; i < count; ++i) {
        const other = { ...createFew(30), id: `other-${i}` };
        const failed = session.ask(other);
        assert.ok(!failed.result.success);
        assert.equal(failed.result.value, null);
        const fresh = start();
        try {
          assert.deepEqual(failed, fresh.ask(other));
        } finally {
          fresh.close();
        }
      }
      const corrected = session.ask(createFew(35));
      const fresh = start();
      try {
        const control = fresh.ask(createFew(35));
        assert.ok(control.result.success);
        assert.deepEqual(corrected.result, control.result);
        assert.ok(control.chain > 0);
        assert.equal(corrected.chain, 0);
      } finally {
        fresh.close();
      }
    } finally {
      session.close();
    }
  });

  test("leaves the other body as it was, to the last bit, and reaches the gaps beyond both neighbours by no more than the joined steps pass on", (): void => {
    const session: ReturnType<typeof open> = open();
    try {
      const first: IAutoMovieStagedMotion = session.compile(createStaging(30));
      const second: IAutoMovieStagedMotion = session.compile(createStaging(35));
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

  test("solves one pose of all again and asks for none of the other body, whose movement stands", (): void => {
    const session: ReturnType<typeof open> = open();
    try {
      session.compile(createFew(30));
      const poses: number = LEVER_POSES! + CHAIN_POSES!;
      const cold: readonly string[] = session.take().computed(POSE);
      assert.equal(cold.length, poses);
      assert.equal(new Set(cold).size, poses);

      session.compile(createFew(35));
      const edited: IWork = session.take();
      assert.equal(edited.computed(POSE).length, 1);
      assert.match(edited.computed(POSE)[0]!, /lever-4\b.*\/lever$/);
      assert.equal(edited.reused(POSE), LEVER_POSES! - 1);
      assert.ok(edited.computed("stagingCompilation.approach").every((unit) => !unit.endsWith("/chain")));
      for (const rig of ["canonicalRig", "rig", "rigClearance"]) assert.deepEqual(edited.computed(`stagingCompilation.${rig}`), [], rig);
    } finally {
      session.close();
    }
  });

  test("solves both ends when the one that gave the other its pose changes, as a new session does", (): void => {
    const [session, fresh]: readonly ReturnType<typeof open>[] = [open(), open()];
    try {
      const [lever, chain] = FEW;
      const edited: IAutoMovieStaging = createStaging(30, [[[0, 10], ...lever.slice(1)], chain], byLinks);
      session!.compile(createFew(30));
      session!.take();
      const motion: IAutoMovieStagedMotion = session!.compile(edited);
      assert.equal(session!.take().computed(POSE).length, 2);
      assert.deepEqual(motion, fresh!.compile(edited));
    } finally {
      session!.close();
      fresh!.close();
    }
  });
});

test.each([1, 2])("cold passes for %i distinct rigs allocate only the read tables they use", (count) => {
  const empty = [0, 0, 0];
  const work: number[][] = [];
  let frames = 0;
  const session = open(undefined, (frame) => {
    ++frames;
    const tables = [frame.reads.called, frame.reads.inputs, frame.reads.lent];
    tables.forEach((table, index) => {
      if (table?.size === 0) ++empty[index]!;
    });
  });
  try {
    for (const angle of [30, 35, 30]) {
      const both = createFew(angle);
      const stage = count === 2 ? both : {
        ...both,
        bodies: both.bodies.slice(0, 1),
        statements: both.statements.filter(({ id }) => id.startsWith("lever")),
      };
      const fresh = open();
      try {
        assert.deepEqual(session.compile(stage), fresh.compile(structuredClone(stage)));
      } finally {
        fresh.close();
      }
      work.push([frames, ...empty]);
      frames = 0;
      empty.fill(0);
    }
    assert.ok(work[0]![0]! >= count && work[1]![0]! > 0);
    assert.deepEqual(work, work.map(([runs]) => [runs, 0, 0, 0]));
  } finally {
    session.close();
  }
});

test.each([1, 2])("admitting %i distinct rigs keeps each new answer without scanning the input again", (count) => {
  const inspected = new Set<object>();
  const session = open(inspected);
  const fresh = open();
  const { store } = session.db;
  try {
    const both = createFew(30);
    const stage = count === 2 ? both : {
      ...both,
      bodies: both.bodies.slice(0, 1),
      statements: both.statements.filter(({ id }) => id.startsWith("lever")),
    };
    const motion = session.compile(stage);
    assert.deepEqual(motion, fresh.compile(structuredClone(stage)));
    const rigs = [...store.records.values()].filter(({ query }) => query.name === "stagingCompilation.canonicalRig");
    assert.equal(rigs.length, count);
    for (const rig of rigs) {
      assert.ok(rig.inputObjects && rig.inputObjects.size > 2);
      assert.equal([...rig.inputObjects].filter((item) => inspected.has(item)).length, 0);
    }
  } finally {
    session.close();
    fresh.close();
  }
});

describe("A lever in a staging that is edited around it", (): void => {
  const both: IAutoMovieStaging = createFew(30);
  const alone: IAutoMovieStaging = {
    ...both, bodies: both.bodies.filter(({ id }) => id === "lever"), statements: both.statements.filter(({ id }) => id.startsWith("lever")),
  };
  /** Units of the lever that a compilation solved. */
  const ofLever = (work: IWork): readonly string[] => work.computed(POSE).filter((unit) => unit.endsWith("/lever"));

  for (const [edit, after] of [
    ["another body that comes behind it", both],
    ["another body that comes before it", { ...both, bodies: [...both.bodies].reverse() }],
    ["another order of its statements", { ...alone, statements: [...alone.statements].reverse() }],
  ] as const)
    test(`keeps its poses through ${edit}, as a new session gives them`, (): void => {
      const [session, fresh]: readonly ReturnType<typeof open>[] = [open(), open()];
      try {
        session!.compile(alone);
        assert.equal(ofLever(session!.take()).length, LEVER_POSES);
        const kept: IAutoMovieStagedMotion = session!.compile(after);
        assert.deepEqual(ofLever(session!.take()), []);
        assert.deepEqual(kept, fresh!.compile(after));
      } finally {
        session!.close();
        fresh!.close();
      }
    });

  test("solves one pose for an edit and none for the way back, which is the first motion again", (): void => {
    const session: ReturnType<typeof open> = open();
    try {
      const solved: number[] = [];
      const [first, , back] = [30, 35, 30].map((angle): IAutoMovieStagedMotion => {
        const motion: IAutoMovieStagedMotion = session.compile(createFew(angle));
        solved.push(session.take().computed(POSE).length);
        return motion;
      });
      // A session keeps the last two answers to each question, so the way back finds the one before the edit.
      assert.deepEqual(solved, [LEVER_POSES! + CHAIN_POSES!, 1, 0]);
      assert.deepEqual(back, first);
    } finally {
      session.close();
    }
  });
});

describe("A moment that comes a quarter of a second later", (): void => {
  const retime = (second: number, angle: IAutoMovieStagingScalar, named: boolean): IAutoMovieStaging => {
    const source: IAutoMovieStaging = createFew(40);
    return {
      ...source,
      statements: source.statements.map((statement) => {
        if (statement.type === "instant" && statement.id === "lever-4") return { ...statement, at: { type: "second", second } };
        if (statement.type !== "goal" || statement.id !== "lever-4-angle") return statement;
        assert.ok(statement.aim.type === "measure");
        return {
          ...statement, ...(named ? { by: [hingeOf("lever")] } : {}),
          aim: { ...statement.aim, within: { least: angle, most: angle } },
        };
      }),
    };
  };
  /** How many poses the later moment solves again, and the angle that the lever has then. */
  const move = (angle: IAutoMovieStagingScalar, named: boolean): readonly [solved: number, angle: number] => {
    const session: ReturnType<typeof open> = open();
    try {
      const before: IAutoMovieStagedMotion = session.compile(retime(4, angle, named));
      assert.ok(Math.abs(readAngle(before, "lever")(4) - 40) <= 0.1);
      session.take();
      const after: IAutoMovieStagedMotion = session.compile(retime(4.25, angle, named));
      return [session.take().computed(POSE).length, readAngle(after, "lever")(4.25)];
    } finally {
      session.close();
    }
  };

  for (const named of [false, true]) {
    const who: string = named ? "by the named joint" : "by whatever can";
    test(`has the pose that was solved for the same angle, ${who}`, (): void => {
      const [solved, angle] = move(40, named);
      assert.equal(solved, 0);
      assert.ok(Math.abs(angle - 40) <= 0.1);
    });

    test(`is solved again for an angle that changes with time, ${who}`, (): void => {
      // It grows by 10 degrees in each second, from 0 at 0 s.
      const [solved, angle] = move({
        keys: [
          { at: { type: "instant", id: "lever-0" }, value: 0, rate: 10 },
          { at: { type: "instant", id: "lever-7" }, value: 70, rate: 10 },
        ],
      }, named);
      assert.equal(solved, 1);
      assert.ok(Math.abs(angle - 42.5) <= 0.1);
    });
  }
});
