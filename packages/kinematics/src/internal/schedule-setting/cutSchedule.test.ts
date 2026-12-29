import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { checkHolders } from "../phase-cut/checkHolders";
import { cutPhases } from "../phase-cut/cutPhases";
import { groupMoments } from "../phase-cut/groupMoments";
import { nearestCut } from "../phase-cut/nearestCut";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { cutSchedule } from "./cutSchedule";

/** The crate rests on the cart between two moments. */
const rests = (id: string, from: string, to: string): IAutoMovieStagingStatement =>
  meetAt(id, spanOf(atMoment(from), atMoment(to)), onBody("cart", "top"), onBody("crate", "under"));

/** Keep the declared seconds, including deliberately contradictory ones. */
function divide(drive: IAutoMovieStaging) {
  const staging = acceptStaged(readStaged(drive));
  const seconds = Float64Array.from(staging.moments, ({ second }, index) => second ?? (index === 0 ? 0 : 4));
  const told: IPasses.IFinding[] = [];
  const result = cutSchedule({ cutPhases, tell: (finding) => told.push(finding) }, staging, { seconds, missed: [] });
  return { ...result, told };
}

test("a pickup keeps its exact second and aliases across the rounding boundary", () => {
  const time = 1 / 1024;
  const nearest = nearestCut(time);
  for (const gap of [0, nearest - 2 ** -24, nearest, nearest + 2 ** -24]) {
    const lift = 1 + gap;
    const drive = createDrive([
      momentAt("early", 1), momentAt("lift", lift), momentAt("alias", lift),
      rests("short", "early", "alias"), momentAt("late", 3), rests("back", "late", "half"),
    ]);
    for (const replace of [false, true]) {
      const { staging, schedule } = divide({
        ...drive, tolerance: { ...drive.tolerance, time },
        bodies: drive.bodies.map((body) => replace && body.id === "crate"
          ? { ...body, replaces: { path: ["crate"], iterations: [], from: atMoment("lift") } }
          : body),
      });
      const crate = staging.bodies.find(({ id }) => id === "crate")!;
      const expected = replace || gap >= nearest ? lift : 1;
      if (replace) {
        assert.ok("pickup" in crate && typeof crate.pickup === "number");
        assert.equal(schedule.seconds[crate.pickup], lift);
      }
      assert.equal(staging.statements.at(-1)!.statement.type, "instant");
      const holds = schedule.phases.filter(({ relations }) => relations.includes(7));
      assert.deepEqual(holds.map(({ interval }) => interval), expected === 1 ? [] : [{ start: 1, end: expected }]);
    }
  }
});

test("another fault cannot shorten a valid contact by rounding its seconds twice", (): void => {
  const nearest = nearestCut(0.001);
  for (const length of [nearest - 1e-9, nearest + 1e-9, 0.0009995, 0.001, 0.001001]) {
    const statements = [momentAt("early", 1), momentAt("later", 1 + length), rests("short", "early", "later")];
    const alone = divide(createDrive(statements));
    const mixed = divide(createDrive([...statements, momentAt("late", 3), rests("back", "late", "half")]));
    assert.equal(mixed.staging.statements[6]!.statement.type, length < nearest ? "instant" : "relation");
    assert.equal(mixed.staging.statements.at(-1)!.statement.type, "instant");
    assert.equal(mixed.told.length, alone.told.length + 1);
    const holds = (one: ReturnType<typeof divide>) => one.schedule.phases.filter(({ relations }) =>
      relations.includes(6)).map(({ interval }) => interval);
    assert.deepEqual(holds(mixed), holds(alone));
    assert.deepEqual(holds(mixed), length < nearest ? [] : [{ start: 1, end: 1 + length }]);
  }
});

test("a missing holder exposes a gap at the next surviving relation", (): void => {
  const drive = createDrive([
    momentAt("early", 1), rests("first", "begin", "early"),
    meetAt("absent", spanOf(atMoment("early"), atMoment("half")), onBody("box"), onBody("crate", "under")),
    rests("last", "half", "end"),
  ]);
  const { told, staging, schedule } = divide({
    ...drive, bodies: drive.bodies.map((body) => body.id === "box"
      ? { ...body, exists: spanOf(atMoment("half"), atMoment("end")) }
      : body),
  });
  assert.deepEqual(told.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["missing", ["statements", 6], "box"], ["missing", ["statements", 7], 1],
  ]);
  assert.equal(staging.statements[6]!.statement.type, "instant");
  assert.deepEqual(schedule.phases.map(({ relations }) => [...relations]), [[5], [], [7]]);
});

test("a frame remembered by another body leaves the gap open, a live move at release closes it", (): void => {
  const statements = [momentAt("later", 3), rests("first", "begin", "half"), rests("last", "later", "end")];
  const point = { x: 0, y: 0, z: 0 };
  const look = goalOnPlace("look", atMoment("half"), onBody("box"), point);
  assert.equal(look.aim.type, "frame");
  const held = divide(createDrive([...statements, {
    ...look, aim: { ...look.aim, in: { type: "held", frame: onBody("crate"), at: atMoment("begin") } },
  }]));
  assert.deepEqual(held.told.map(({ kind, segments }) => [kind, segments]), [["missing", ["statements", 6]]]);
  const move = (at: string) => divide(createDrive([...statements, goalOnPlace("moves", atMoment(at), onBody("crate"), point)]));
  assert.deepEqual(move("half").told, []);
  assert.deepEqual(move("later").told, held.told);
  const landing = meetAt("lands", spanOf(atMoment("later"), atMoment("end")),
    onBody("cart", "top"), onBody("crate", "under"), { begin: { over: 0.1 } });
  assert.deepEqual(divide(createDrive([...statements.slice(0, 2), landing])).told, []);
});

test("multiple gaps read the movers of unrelated bodies once each", (): void => {
  for (const size of [8, 16]) {
    const moments = Array.from({ length: 2 * size }, (_, i) => momentAt(`t${i}`, i / size));
    const holds = Array.from({ length: size }, (_, i) => rests(`hold${i}`, `t${2 * i}`, `t${2 * i + 1}`));
    const others = Array.from({ length: size }, (_, i) =>
      goalOnPlace(`other${i}`, atMoment(`t${2 * i + 1}`), onBody("box"), { x: 0, y: 0, z: 0 }));
    const staging = acceptStaged(readStaged(createDrive([...moments, ...holds, ...others])));
    const seconds = Float64Array.from(staging.moments, ({ second }, index) => second ?? (index === 0 ? 0 : 4));
    let reads = 0;
    const statements = staging.statements.map((one) => one.statement.type !== "goal" ? one : {
      ...one, get frames() {
        ++reads;
        return one.frames;
      },
    });
    const groups = groupMoments(seconds, nearestCut(0.001), statements, staging.bodies);
    const found = checkHolders({ ...staging, statements }, groups);
    assert.equal(found.length, size - 1);
    assert.equal(reads, size);
  }
});

/** What is told, by kind and place, and the type of each statement that is played. */
const cut = (added: readonly IAutoMovieStagingStatement[]) =>
  withTimed(createDrive(added), ({ staging, schedule, told }) => ({
    told: told.map(({ kind, segments }) => [kind, segments.join(".")] as const),
    types: staging.statements.slice(-added.length).map(({ statement }) => statement.type),
    borders: schedule.phases.map(({ interval }) => interval.start),
  }));

describe("Statements that stand against each other at their seconds", (): void => {
  test("a gap between two holders is told once at the later one, and both are played", (): void => {
    const { told, types, borders } = cut([momentAt("later", 3), rests("first", "begin", "half"), rests("second", "later", "end")]);
    assert.deepEqual(told, [["missing", "statements.6"]]);
    assert.deepEqual(types, ["instant", "relation", "relation"]);
    assert.deepEqual(borders, [0, 2, 3]);
  });

  test("holders that share their moment leave nothing to tell", (): void => {
    assert.deepEqual(cut([rests("first", "begin", "half"), rests("second", "half", "end")]).told, []);
  });

  test("a statement whose end comes before its begin is left out, and the others are played", (): void => {
    const { told, types } = cut([momentAt("later", 3), rests("whole", "begin", "end"), rests("back", "later", "half")]);
    assert.ok(told.some(([kind, place]) => kind === "conflict" && place === "statements.6"), JSON.stringify(told));
    assert.deepEqual(types, ["instant", "relation", "instant"]);
  });

  test("the one of many statements that a fault hangs on is found by halves", (): void => {
    for (const [count, faulty] of [[7, 3], [63, 40], [63, 1]] as const) {
      const goals = Array.from({ length: count }, (_, index) => goalOnPlace(`goal-${index}`, atMoment("half"), onBody("box"), { x: 1, y: 0, z: 0 }));
      withTimed(createDrive(goals), ({ staging, schedule }) => {
        const number: number = staging.statements.findIndex(({ address }) => address.path[0] === `goal-${faulty}`);
        let cuts: number = 0;
        const told: IPasses.IFinding[] = [];
        const { staging: played } = cutSchedule({
          cutPhases: (props) => {
            ++cuts;
            return props.staging.statements[number]!.statement.type === "instant" ? { success: true, value: schedule } : {
              success: false, value: schedule,
              errors: [stagingFinding({ kind: "conflict", segments: [], value: null, expected: "No fault", reason: "It is told as long as one goal stands.", fix: "Leave that goal out." })],
            };
          },
          tell: (finding) => told.push(finding),
        }, staging, { seconds: schedule.seconds, missed: schedule.missed });
        assert.deepEqual(told.map(({ segments }) => segments), [["statements", number]]);
        assert.equal(played, staging);
        // The whole, all without a goal, and two halves each time that what is left is halved.
        assert.ok(cuts <= 2 + 2 * Math.log2(count + 1), `${cuts} cuts among ${count} goals`);
      });
    }
  });
});
