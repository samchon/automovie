import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
  IAutoMovieStaging,
  IAutoMovieStagingMeeting,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { viewPieces } from "../motion-measuring/viewPieces";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { spanOf } from "../test/trial/spanOf";
import type { IPairTable } from "./IPairTable";
import { openContext } from "./openContext";
import { pairLinks } from "./pairLinks";
import { preparePairTable } from "./preparePairTable";

const whole: IAutoMovieMotionInterval = { start: 0, end: 1 };

function rigOf({ rig }: IAutoMovieResolvedBody): IAutoMovieResolvedRig {
  return rig;
}

function blocks(
  count: number,
  scale: number,
  reversed: boolean,
  statements: IAutoMovieStagingMeeting[],
): AutoMovieKinematicsClearanceMeasuring.IMovement {
  const half: IAutoMovieVector3 = { x: scale, y: scale / 2, z: scale / 4 };
  const bodies: playStated.IBody[] = Array.from({ length: count }, (_: unknown, i: number): playStated.IBody => {
    const id: string = `part${i}`;
    const rig: IAutoMovieRig = createBlockRig({ id, half, mass: 1, sites: [] });
    return { id, rig, place: [[0, scale], scale * i, 0] };
  });
  const { staging, schedule, motion }: playStated.IPlayed = playStated({
    end: 1, bodies: reversed ? bodies.reverse() : bodies, instants: { split: 0.5 }, statements,
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, motion);
  const prepared: AutoMovieKinematicsClearanceMeasuring.IPrepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(rigOf) }));
  return { staging, schedule, pieces, prepared };
}

function law(type: "solid" | "pass", a: string[], b: string[]): IAutoMovieStagingMeeting {
  return { type: "meeting", id: type, during: spanOf(atMoment("start")), a: { bodies: a }, b: { bodies: b }, law: { type } };
}

/** The comparison reader visits all links, without the table's optional list of candidates. */
interface IComparison {
  readonly all: number;
  readonly checks: number;
  readonly pairs: readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[];
}

function compare(table: IPairTable.IDuring, moves: readonly boolean[], first: Int32Array): IComparison {
  let checks: number = 0;
  const { present, units, lawOf }: IPairTable.IDuring = table;
  function read(input: IPairTable.IDuring): readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] {
    return pairLinks({
      ...input,
      lawOf(a: ISolidUnit, b: ISolidUnit): IPairLaw | string | null {
        ++checks;
        return table.lawOf(a, b);
      },
    }, moves, first);
  }
  const expected: readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] = read({ present, units, lawOf });
  const all: number = checks;
  checks = 0;
  const pairs: readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] = read(table);
  assert.deepEqual(pairs, expected);
  return { all, checks, pairs };
}

test("only meetings that can impose a gap need a law lookup among moving links", (): void => {
  const counts: number[] = [8, 16].flatMap((n: number): number[] => {
    const one: string[] = ["part1"];
    const other: string[] = [`part${n - 1}`];
    const simple: IAutoMovieStagingMeeting = law("solid", one, other);
    const pass: IAutoMovieStagingMeeting = law("pass", other, one);
    const group: IAutoMovieStagingMeeting = law("solid", [...one, "part3"], ["part4", ...other]);
    return [[], [simple], [pass], [simple, pass], [group]].map((statements: IAutoMovieStagingMeeting[], i: number): number => {
      const movement: AutoMovieKinematicsClearanceMeasuring.IMovement = blocks(n, n === 8 ? 0.01 : 1, n === 16, statements);
      const table: IPairTable = preparePairTable(openContext(movement), movement.prepared.rules);
      const { all, checks, pairs }: IComparison = compare(table.during(whole), table.moves, movement.prepared.first);
      assert.equal(all, n === 8 ? 28 : 120);
      assert.equal(pairs.length, [0, 1, 0, 0, 4][i]);
      const reader: Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> = AutoMovieKinematicsClearanceMeasuring.read(movement, "stages");
      assert.deepEqual(reader.during(whole), [{ until: 1, pairs }]);
      return checks;
    });
  });
  // An explicit passage may override an earlier meeting, which still needs a decision.
  assert.deepEqual(counts, [0, 1, 0, 1, 4, 0, 1, 0, 1, 4]);
});

test("a whole link keeps its least gap unless one solid passes or lacks a law", (): void => {
  const base: AutoMovieKinematicsClearanceMeasuring.IMovement = blocks(2, 0.25, false, []);
  const rig: IAutoMovieRig = base.staging.bodies[0]!.rig.rig;
  const first: IAutoMovieRigLink = rig.links[0]!;
  const extra: IAutoMovieRigSolid = { ...first.solids[0]!, id: "extra" };
  const split: IAutoMovieRig = { ...rig, links: [{ ...first, solids: [...first.solids, extra] }] };
  const all: IAutoMovieStagingMeeting = law("solid", ["moving"], ["fixed"]);
  const partial: IAutoMovieStagingMeeting = { ...law("pass", ["moving"], ["fixed"]), a: { bodies: ["moving"], only: [{ body: "moving", part: "extra" }] } };
  const deeper: IAutoMovieStagingMeeting = { ...partial, id: "deeper", law: { type: "solid", depth: 0.004 } };
  for (const reversed of [false, true]) {
    const bodies: playStated.IBody[] = [
      { id: "moving", rig: split, place: [[0, 1], 0, 0] }, { id: "fixed", rig, fixed: true },
    ];
    if (reversed) bodies.reverse();
    for (const statements of [[deeper], [all, partial], [all, deeper], [deeper, all]]) {
      const { staging, schedule, motion }: playStated.IPlayed = playStated({ bodies, statements, end: 1 });
      const pieces: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, motion);
      const prepared: AutoMovieKinematicsClearanceMeasuring.IPrepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(rigOf) }));
      const table: IPairTable = preparePairTable(openContext({ staging, schedule, pieces }), prepared.rules);
      const { pairs }: IComparison = compare(table.during(whole), table.moves, prepared.first);
      const gaps: number[] = statements.length === 1 || statements[1] === partial ? [] : [statements[1] === all ? -0.0005 : -0.004];
      assert.deepEqual(pairs.map(({ pair }: AutoMovieKinematicsClearanceMeasuring.IStagePair): number => pair.gap), gaps);
    }
  }
});

test("a dense table retains direction, original link order, equal-gap precedence and immobile exclusions", (): void => {
  const units: ISolidUnit[] = [0, 0, 1, 2].map(
    (body: number, index: number): ISolidUnit => ({ body, link: 0, numbers: [index], solids: [] }),
  );
  const table: IPairTable.IDuring = {
    units, present: [0, 1, 2],
    lawOf(a: ISolidUnit, b: ISolidUnit): IPairLaw {
      return { type: "inside", gap: -0, isFirstInside: false, slack: 0, statement: a.numbers[0]!,
        away: true, yields: b.body === 1 ? "a" : "both" };
    },
  };
  const first: Int32Array = Int32Array.of(0, 3, 5);
  const { checks, pairs }: IComparison = compare(table, [true, false, false], first);
  assert.equal(checks, 4);
  assert.deepEqual(pairs, [
    { pair: { type: "inside", a: 3, b: 0, gap: -0 }, statement: 0, away: true, yields: "a" },
    { pair: { type: "inside", a: 5, b: 0, gap: -0 }, statement: 0, away: true, yields: "both" },
  ]);
  assert.equal(compare(table, [false, false, false], first).checks, 0);
});

test("overlapping stage requests share each law decision and keep their own pairs", (): void => {
  const rig: IAutoMovieRig = createBlockRig({ id: "box", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  const { staging, schedule, motion }: playStated.IPlayed = playStated({
    end: 1, instants: { split: 0.5 }, clearance: { margin: 0.02 },
    bodies: [{ id: "a", rig }, { id: "b", rig }, { id: "c", rig, place: [[0, 1], 0, 0] }],
    statements: [{ ...law("pass", ["a"], ["c"]), during: spanOf(atMoment("split")) }],
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, motion);
  const prepared: AutoMovieKinematicsClearanceMeasuring.IPrepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(rigOf) }));
  const counts: number[][] = [false, true].map((onlyStages: boolean): number[] => {
    let reads: number = 0;
    const input: IAutoMovieStaging = { ...staging.staging, get clearance(): IAutoMovieStaging["clearance"] {
      ++reads;
      return staging.staging.clearance;
    } };
    const movement: AutoMovieKinematicsClearanceMeasuring.IMovement = { staging: { ...staging, staging: input }, schedule, pieces, prepared };
    const reader: Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> = onlyStages
      ? AutoMovieKinematicsClearanceMeasuring.read(movement, "stages")
      : AutoMovieKinematicsClearanceMeasuring.read(movement);
    const preparedReads: number = reads;
    const late: IAutoMovieMotionInterval = { start: 0.5, end: 0.8 };
    const second: readonly AutoMovieKinematicsClearanceMeasuring.IStage[] = reader.during(late);
    const first: readonly AutoMovieKinematicsClearanceMeasuring.IStage[] = reader.during({ start: 0, end: 0.5 });
    const afterBoth: number = reads;
    function row(a: number): AutoMovieKinematicsClearanceMeasuring.IStagePair {
      return {
        pair: { type: "apart", a, b: 2, gap: 0.02 }, statement: -1, away: true, yields: null,
      };
    }
    assert.deepEqual(first, [{ until: 0.5, pairs: [row(0), row(1)] }]);
    assert.deepEqual(second, [{ until: 0.8, pairs: [row(1)] }]);
    Object.assign(first[0]!.pairs[0]!.pair, { gap: 1 });
    Object.assign(second[0]!.pairs[0]!, { statement: 2 });
    assert.deepEqual(reader.during({ start: 0.5, end: 0.5 }), []);
    assert.deepEqual(reader.during(whole), [
      { until: 0.5, pairs: [row(0), row(1)] }, { until: 1, pairs: [row(1)] },
    ]);
    assert.deepEqual(reader.during(late), [{ until: 0.8, pairs: [row(1)] }]);
    return [afterBoth - preparedReads, reads - afterBoth];
  });
  // Two pairs are decided in each of the two times at the first question, and none at a later one.
  assert.deepEqual(counts, [[4, 0], [4, 0]]);
});

test("a passage leaves the shared gap in force on both sides of its declared time", (): void => {
  const rig: IAutoMovieRig = createBlockRig({ id: "unit", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  for (const reversed of [false, true]) {
    const bodies: playStated.IBody[] = [
      { id: "base", rig, fixed: true }, { id: "slider", rig, place: [[-0.5, 1], 0, 0] },
    ];
    const { staging, schedule, motion }: playStated.IPlayed = playStated({
      end: 1, instants: { enter: 0.25, leave: 0.75 }, clearance: { margin: 0.04 },
      bodies: reversed ? bodies.reverse() : bodies,
      statements: [{
        ...law("pass", ["slider"], ["base"]), during: spanOf(atMoment("enter"), atMoment("leave")),
      }],
    });
    const prepared: AutoMovieKinematicsClearanceMeasuring.IPrepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(rigOf) }));
    const movement: AutoMovieKinematicsClearanceMeasuring.IMovement = { staging, schedule, prepared, pieces: viewPieces(staging, motion) };
    const outside: readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] = [{
      pair: { type: "apart", a: 0, b: 1, gap: 0.04 }, statement: -1, away: true, yields: null,
    }];
    for (const reader of [AutoMovieKinematicsClearanceMeasuring.read(movement, "stages"),
      AutoMovieKinematicsClearanceMeasuring.read(movement)]) {
      assert.deepEqual(reader.during({ start: 0.75, end: 1 }), [{ until: 1, pairs: outside }]);
      assert.deepEqual(reader.during({ start: 0.125, end: 0.125 }), []);
      assert.deepEqual(reader.during(whole), [
        { until: 0.25, pairs: outside }, { until: 0.75, pairs: [] }, { until: 1, pairs: outside },
      ]);
    }
  }
});

test("an explicit clear meeting before and after a passage keeps its direction and margin", (): void => {
  const clear: IAutoMovieStagingMeeting = {
    ...law("solid", ["part1"], ["part0"]), id: "outside",
    law: { type: "clear", margin: 0.07, yields: "a" },
  };
  for (const reversed of [false, true]) {
    const rig: IAutoMovieRig = createBlockRig({ id: "unit", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const bodies: playStated.IBody[] = [
      { id: "part0", rig, fixed: true }, { id: "part1", rig, place: [[-0.5, 1], 0, 0] },
    ];
    const { staging, schedule, motion }: playStated.IPlayed = playStated({
      end: 1, instants: { enter: 0.25, leave: 0.75 }, clearance: { margin: 0.04 },
      bodies: reversed ? bodies.reverse() : bodies,
      statements: [clear, {
        ...law("pass", ["part0"], ["part1"]), during: spanOf(atMoment("enter"), atMoment("leave")),
      }],
    });
    const prepared: AutoMovieKinematicsClearanceMeasuring.IPrepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(rigOf) }));
    const movement: AutoMovieKinematicsClearanceMeasuring.IMovement = { staging, schedule, prepared, pieces: viewPieces(staging, motion) };
    const outside: readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] = [{
      pair: { type: "apart", a: 0, b: 1, gap: 0.07 },
      statement: staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === "outside"),
      away: true, yields: reversed ? "a" : "b",
    }];
    for (const reader of [AutoMovieKinematicsClearanceMeasuring.read(movement, "stages"),
      AutoMovieKinematicsClearanceMeasuring.read(movement)]) {
      assert.deepEqual(reader.during({ start: 0.25, end: 0.75 }), [{ until: 0.75, pairs: [] }]);
      assert.deepEqual(reader.during(whole), [
        { until: 0.25, pairs: outside }, { until: 0.75, pairs: [] }, { until: 1, pairs: outside },
      ]);
    }
  }
});
