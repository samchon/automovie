import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberDrawn,
  IAutoMovieNumberSum,
  IAutoMovieStagingGoal,
  IAutoMovieStagingNumber,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";
import { createReading } from "./createReading";
import { listStatements } from "./listStatements";
import { operandReader } from "./operandReader";

test("a delay term is read once per bound, without searching plain sums for draws", (): void => {
  const counts = [4, 8].map((count) => {
    let reads = 0;
    const delay: IAutoMovieNumberSum = {
      type: "sum", terms: [{ get value() { ++reads; return 0.25; } }],
    };
    const declared = createDrive(Array.from({ length: count }, (_, i) => ({
      type: "instant" as const, id: "bound" + i,
      bounds: [{ after: atMoment("begin"), least: delay, most: delay }],
    })));
    const staging = acceptStaged(readStaged(declared));
    for (const { statement } of staging.statements.slice(-count)) {
      assert.ok(statement.type === "instant");
      assert.equal(statement.bounds?.[0]?.least, 0.25);
      assert.equal(statement.bounds?.[0]?.most, 0.25);
    }
    return reads;
  });
  assert.deepEqual(counts, [8, 16]);
});

test("repeated requests for one sum share its value only within the occurrence", (): void => {
  const counts = [4, 8].map((count) => {
    const staging = createDrive(Array.from({ length: count }, (_, i) => momentAt("m" + i, 1)));
    const reading = createReading("sums", { ...staging, bodies: [] }, {}, {
      groups: () => null, ran: () => null, needed: () => null,
    });
    listStatements(reading, staging.statements, ["statements"]);
    let reads = 0;
    const sum: IAutoMovieNumberSum = {
      type: "sum", terms: [{ get value() { ++reads; return 0.25; } }],
    };
    for (const entry of reading.entries.slice(-count)) {
      const read = operandReader(reading, entry);
      assert.equal(read(sum, ["offset"]), 0.25);
      assert.equal(read(sum, ["offset"]), 0.25);
    }
    assert.deepEqual(reading.report.errors, []);
    return reads;
  });
  assert.deepEqual(counts, [4, 8]);
});

const open = { type: "open" } as const;

test("authored weights keep a preferred duration soft and an offset exact", (): void => {
  const half: IAutoMovieNumberSum = { type: "sum", terms: [{ value: 0.8, factor: 0.5 }] };
  const elapsed: IAutoMovieInstantReference = {
    type: "between", from: atMoment("begin"), to: atMoment("half"),
    share: { type: "sum", terms: [{
      value: { type: "least", terms: [{ value: 0.75 }, { value: 1, factor: 0.5 }] },
    }] },
    of: { type: "sum", terms: [{ value: 1 }, { value: {
      type: "greatest", terms: [{ value: 0 }, { value: 1 }],
    } }] },
  };
  const at = (id: string, after: IAutoMovieInstantReference): IAutoMovieStagingStatement => ({
    type: "instant", id, bounds: [{ after, least: 0, most: 0 }],
  });
  withTimed(createDrive([
    { type: "instant", id: "wish", bounds: [{ after: atMoment("begin"), least: 0.6, prefers: half }] },
    at("part", elapsed),
    at("fixed", { type: "instant", id: "begin", offset: half }),
  ]), ({ staging, schedule }) => {
    const time = (id: string): number => schedule.seconds[staging.statements.find(({ statement }) => statement.id === id)!.from]!;
    near(time("wish"), 0.6, 1e-12, "a limit lengthens the wish");
    near(time("part"), 0.5, 1e-12, "a quarter of two seconds");
    near(time("fixed"), 0.4, 1e-12, "a fixed delay");
  });
});

test("an even pace ramps for a declared share of its seconds, which bounds the time of its way", (): void => {
  const goes = (left: number) => readStaged(createDrive([{
    type: "path", id: "goes", during: { type: "interval", from: atMoment("half"), to: atMoment("end") },
    pace: { type: "even", ramp: { type: "sum", terms: [{ value: 0.5 }, { value: 0.5, factor: -left }] } },
    course: {
      type: "points", frame: onBody("box"), in: TRIAL_WORLD, attitude: { type: "free" },
      points: [{ place: { x: 1, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 3 } }],
    },
  }]));
  const { statements, durations } = acceptStaged(goes(0.2));
  const { statement, from, to } = statements.at(-1)!;
  assert.ok(statement.type === "path" && statement.pace.type === "even");
  near(statement.pace.ramp, 0.4, 1e-12, "four fifths of half a second");
  assert.ok(durations.some((one) => one.from === from && one.to === to && Math.abs(one.least - 0.8) <= 1e-12), "both ramps fit in the way");
  assert.ok(refuseStaged(goes(1.5)).some(({ segments }) => segments.includes("ramp")), "a ramp below 0");
});

test("an elapsed share reports a zero total at its own field", (): void => {
  const after: IAutoMovieInstantReference = {
    type: "between", from: atMoment("begin"), to: atMoment("half"), share: 0.25,
    of: { type: "sum", terms: [{ value: 1 }, { value: 1, factor: -1 }] },
  };
  const errors = refuseStaged(readStaged(createDrive([{
    type: "instant", id: "part", bounds: [{ after, least: 0, most: 0 }],
  }])));
  assert.deepEqual(errors.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["range", ["statements", 4, "bounds", 0, "after", "of"], 0],
  ]);
});

test("unwrapped angles keep whole turns and leave a short arc free", (): void => {
  const turn = (id: string, axis: IAutoMovieVector3, to: number | null): IAutoMovieStagingGoal => ({
    type: "goal", id, when: { type: "moment", at: atMoment("end") },
    aim: {
      type: "frame", in: TRIAL_WORLD, frame: onBody("walker", "tip-0"),
      turns: { axis, count: to === null ? 0 : { type: "winding", from: 0, to } },
    },
  });
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const z: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const { statements } = acceptStaged(readStaged(stageSixLegged([
    momentAt("end", 2),
    turn("positive", x, 180), turn("negative", x, -180), turn("explicit", z, null),
    turn("back", x, -240), turn("tie", z, 540), turn("past", z, 541), turn("reverse", x, -540),
  ])));
  assert.deepEqual(statements.flatMap(({ statement }) =>
    statement.type === "goal" && statement.aim.type === "frame"
      ? [[statement.id, statement.aim.turns?.count]] : []), [
    ["explicit", 0], ["back", -1], ["tie", 1], ["past", 2], ["reverse", -1],
  ]);
});

test("a weighted angle wraps onto the positive half turn after scaling", (): void => {
  const facing: IAutoMovieNumberSum = {
    type: "sum", terms: [{ value: 30, factor: [-1, 2] }, { value: -30 }], factor: 2, wrap: "degrees",
  };
  const placed = acceptStaged(readStaged(createDrive([{
    type: "goal", id: "heading", when: { type: "moment", at: atMoment("half") },
    aim: { type: "frame", frame: onBody("crate"), in: TRIAL_WORLD,
      hold: { x: open, y: open, z: open, turnX: open, turnY: { type: "held", value: facing }, turnZ: open } },
  }]))).statements.at(-1)!.statement;
  assert.ok(placed.type === "goal" && placed.aim.type === "frame");
  const held = placed.aim.hold?.turnY;
  assert.ok(held?.type === "held" && typeof held.value === "number");
  near(held.value, 180, 1e-12, "the positive tie");
});

test("a share beyond one pass ends at the correct boundary or the end of the cycle", (): void => {
  const edge = (side: "begin" | "end"): IAutoMovieInstantReference => ({ type: "edge", statement: "drive", side });
  const mark = (id: string, after: IAutoMovieInstantReference): IAutoMovieStagingStatement => ({
    type: "instant", id, bounds: [{ after, least: 0, most: 0 }],
  });
  const later = (share: number): IAutoMovieInstantReference => ({
    type: "between", from: edge("begin"), to: edge("end"), share, passed: atMoment("passed"),
  });
  withTimed(stageSixLegged([
    momentAt("start", 0),
    {
      type: "cycle", id: "drive", from: atMoment("start"), until: { type: "passes", count: 3 },
      period: { least: 1, most: 1 },
      members: [{ phase: 0, statements: [
        mark("passed", edge("end")), mark("next", later(1.25)), mark("later", later(2)),
      ] }],
    },
  ]), ({ staging, schedule }) => {
    const clock = (id: string): number[] => staging.statements
      .filter(({ statement }) => statement.id === id)
      .map(({ from }) => schedule.seconds[from]!);
    for (const [name, expected] of [["next", [1.25, 2.25, 3]], ["later", [2, 3, 3]]] as const) {
      const seconds: number[] = clock(name);
      assert.equal(seconds.length, expected.length);
      expected.forEach((second, pass) => near(seconds[pass]!, second, 1e-12, name));
    }
  });
});

test("a weighted pass share keeps the phase and clamps at the last pass", (): void => {
  const edge = (side: "begin" | "end"): IAutoMovieInstantReference => ({ type: "edge", statement: "drive", side });
  const mark = (id: string, extra: number): IAutoMovieStagingStatement => ({
    type: "instant", id, bounds: [{
      after: {
        type: "between", from: edge("begin"), to: edge("end"), passed: "cycle",
        share: { type: "sum", terms: [{ value: 1 }, { value: extra }] },
      },
      least: 0, most: 0,
    }],
  });
  withTimed(stageSixLegged([
    momentAt("start", 0),
    {
      type: "cycle", id: "drive", from: atMoment("start"), until: { type: "passes", count: 3 },
      period: { least: 1, most: 1 },
      members: [{ phase: 0.25, statements: [mark("next", 0.25), mark("later", 1)] }],
    },
  ]), ({ staging, schedule }) => {
    for (const [id, expected] of [["next", [1.5, 2.5, 3.25]], ["later", [2.25, 3.25, 3.25]]] as const) {
      const times = staging.statements.filter(({ statement }) => statement.id === id)
        .map(({ from }) => schedule.seconds[from]!);
      assert.equal(times.length, expected.length);
      expected.forEach((second, pass) => near(times[pass]!, second, 1e-12, id));
    }
  });
});

test("a number drawn for each pass is shared by the statements of one pass and drawn anew for the next", (): void => {
  const read = (per: "pass" | "occurrence") => {
    const mark = (id: string): IAutoMovieStagingStatement => {
      const value: IAutoMovieStagingNumber = { type: "drawn", law: "even", mean: 1, deviation: 0.35, per, seed: 5, key: "gap" };
      return { type: "instant", id, bounds: [{ after: atMoment("begin"), least: value, most: value }] };
    };
    const resolved = acceptStaged(readStaged(createDrive([
      {
        type: "cycle", id: "drive", from: atMoment("begin"), until: { type: "passes", count: 2 },
        period: { least: 1, most: 1 }, members: [{ phase: 0, statements: [mark("first"), mark("second")] }],
      },
    ])));
    return ["first", "second"].map((id) => resolved.durations
      .filter(({ statement }) => statement?.path.at(-1) === id)
      .map(({ least }) => least));
  };
  const [first, second] = read("pass");
  assert.equal(first!.length, 2);
  assert.deepEqual(first, second);
  assert.notEqual(first![0], first![1]);
  // Drawn for each occurrence, two statements of one pass part.
  const [one, other] = read("occurrence");
  assert.notEqual(one![0], other![0]);
});

test("equal least and most sum-wrapped unkeyed draws align across seeds even when cloned", (): void => {
  const makeDrawn = (seed: number, key?: string): IAutoMovieNumberDrawn => ({
    type: "drawn",
    law: "even",
    mean: 1,
    deviation: 0.35,
    per: "occurrence",
    seed,
    ...(key === undefined ? {} : { key }),
  });
  const makeSum = (seed: number, key?: string): IAutoMovieNumberSum<IAutoMovieStagingNumber> => ({
    type: "sum",
    terms: [{ value: makeDrawn(seed, key) }, { value: 0.1 }],
  });
  for (const seed of [3, 17, 41, 97] as const) {
    // Cloned ASTs in instant.bounds and cycle.period must draw identically and never contradict.
    const staging = createDrive([
      {
        type: "instant",
        id: "exactInstant",
        bounds: [{ after: atMoment("begin"), least: makeSum(seed), most: makeSum(seed) }],
      },
      {
        type: "cycle",
        id: "exactCycle",
        from: atMoment("begin"),
        until: { type: "passes", count: 2 },
        period: { least: makeSum(seed), most: makeSum(seed) },
        members: [{ phase: 0, statements: [] }],
      },
    ]);
    const resolved = acceptStaged(readStaged(staging));
    const instantBound = resolved.durations.find(
      ({ statement }) => statement?.path[0] === "exactInstant",
    );
    assert.ok(instantBound !== undefined);
    near(instantBound.least, instantBound.most, 1e-12, `instant exact seed ${seed}`);
    const cycleBound = resolved.durations.find(
      ({ statement }) => statement?.path[0] === "exactCycle",
    );
    assert.ok(cycleBound !== undefined);
    near(cycleBound.least, cycleBound.most, 1e-12, `cycle exact seed ${seed}`);
  }

  // Distinct explicit keys stay independent (can differ across seeds).
  let differed: boolean = false;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const res = readStaged(createDrive([
      {
        type: "instant",
        id: "keyedInstant",
        bounds: [{
          after: atMoment("begin"),
          least: { type: "sum", terms: [{ value: makeDrawn(seed, "low"), factor: 0.25 }, { value: 0.1 }] },
          most: { type: "sum", terms: [{ value: makeDrawn(seed, "high"), factor: 0.25 }, { value: 1.5 }] },
        }],
      },
    ]));
    const bound = acceptStaged(res).durations.find(({ statement }) => statement?.path[0] === "keyedInstant");
    assert.ok(bound !== undefined);
    if (Math.abs((bound.most - 1.5) - (bound.least - 0.1)) > 1e-9) {
      differed = true;
      break;
    }
  }
  assert.ok(differed, "distinct explicit keys must draw independently");
});
