import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingAdditionFrame,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { IPasses } from "../leg-solving/IPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import type { IMovedFrame } from "./IMovedFrame";
import { frameSlots } from "./frameSlots";
import { layAdded } from "./layAdded";
import { movedAt } from "./movedAt";
import { wantedFrames } from "./wantedFrames";

const { distance, angle } = TRIAL_SETTING.tolerance;
const LIFE = { start: 0, end: 4 };

/** Number of the first addition of a case, behind the four moments. */
const FIRST: number = 4;

/** An addition of a constant size on frames, over some seconds. */
const shake = (id: string, from: string, to: string, targets: readonly Omit<IAutoMovieStagingAdditionFrame, "type">[]): IAutoMovieStagingStatement => ({
  type: "addition", id, during: spanOf(atMoment(from), atMoment(to)), ramp: 0,
  law: { type: "keys", curve: { keys: [{ at: atMoment(from), value: 1 }] } },
  on: targets.map((one) => ({ type: "frame", ...one })),
});
const move = (frame: IAutoMovieFrameReference, y: number, within: IAutoMovieFrameReference = TRIAL_WORLD) => ({ frame, in: within, move: { x: 0, y, z: 0 } });

/** Two rows without a movement of their joints. The mast goes 1 m in a second along Z, turned by 90° about Z, and the flag stands. */
const ask = (added: readonly IAutoMovieStagingStatement[], bodies: readonly number[] = [0, 1]) => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "rows", end: atMoment("end"),
    bodies: ["mast", "flag"].map((id) => placeBody(id, createRowRig(id, ["low"]), {}, true)),
    statements: [momentAt("begin", 0), momentAt("one", 1), momentAt("two", 2), momentAt("end", 4), ...added],
  });
  const { x, y, z, w } = turnBy("z", 90);
  const pieces: readonly IAutoMovieResolvedPieces[] = [
    { place: lineCurve("place", 0, 4, [0, 0, 0], [0, 0, 4]), attitude: standCurve("attitude", [x, y, z, w], LIFE) },
    { place: standCurve("place", [1, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE) },
  ].map((curves, body) => ({ body, interval: LIFE, holder: -1, ...curves, coordinates: [null], still: new Float64Array(1) }));
  const told: IPasses.IFinding[] = [];
  const frames: readonly IMovedFrame[] = wantedFrames(
    { ...timed, passes: { ...timed.passes, tell: (finding) => told.push(finding) } },
    { pieces: pieces.filter(({ body }) => bodies.includes(body)), added: layAdded(timed, pieces, null) },
  );
  return { frames, told };
};

describe("Where additions want a frame", (): void => {
  test("it is the place in the movement below with the shift in the named axes", (): void => {
    const { frames } = ask([shake("shakes", "one", "two", [move(onBody("mast"), 0.02, onBody("mast"))])]);
    const [moved, ...others] = movedAt(frames, 1.5, "right");
    assert.ok(moved !== undefined && others.length === 0);
    assert.deepEqual([moved.statement, moved.target, moved.shift, moved.turn], [FIRST, 0, true, false]);
    // Y of the mast points against X of the world.
    const { position } = moved.at;
    [[position.x, -0.02], [position.y, 0], [position.z, 1.5]].forEach(([value, expected], axis) => near(value!, expected!, distance / 8, `axis ${axis}`));
    near(moved.velocity!.linear.z, 1, 0.01, "It drives on");
  });

  test("frame targets count the earlier frames once even when asked in reverse", (): void => {
    for (const count of [32, 64]) {
      let reads = 0;
      const on = Array.from({ length: count }, (_, index) => index % 2 === 0
        ? { get type(): "coordinate" { ++reads; return "coordinate"; }, coordinate: { body: "mast", of: "low" }, factor: 1 }
        : { get type(): "frame" { ++reads; return "frame"; }, ...move(onBody("flag"), 0.01) });
      const slot = frameSlots(on);
      for (let i = count - 1; i > 0; i -= 2) assert.equal(slot(i), i - 1);
      assert.equal(reads, count - 1);

      const addition = shake("sum", "one", "two", Array.from({ length: count }, (_, index) =>
        move(onBody("flag"), 0.001, index % 2 === 0 ? TRIAL_WORLD : onBody("mast"))));
      const { frames, told } = ask([addition]);
      assert.deepEqual(told, []);
      assert.equal(frames.length, 1);
      assert.deepEqual(frames[0]!.targets.map(({ target }) => target), Array.from(on.keys()));
      const { position } = movedAt(frames, 1.5, "right")[0]!.at;
      near(position.x, 1 - 0.001 * count / 2, distance / 8, "the mast turns half the shifts");
      near(position.y, 0.001 * count / 2, distance / 8, "the other half point up");
    }
  });

  test("the check gets the place alone where nothing asks for a turn", (): void => {
    const { frames: [frame] } = ask([shake("shakes", "one", "two", [move(onBody("mast"), 0.02)])]);
    assert.deepEqual(frame!.wanted.map(({ statement, target, place, attitude }) => [statement, target, place === frame!.curves.place, attitude]), [[FIRST, 0, true, null]]);
    assert.deepEqual(frame!.interval, { start: 1, end: 2 });
    assert.deepEqual([frame!.seconds[0], frame!.seconds.at(-1)], [1, 2]);
  });

  test("additions on one frame give it one place together", (): void => {
    const turn = (z: number) => ({ frame: onBody("flag"), in: TRIAL_WORLD, turn: { x: 0, y: 0, z } });
    const { frames } = ask([
      shake("first", "begin", "two", [move(onBody("flag"), 0.02), turn(10)]),
      shake("second", "one", "end", [move(onBody("mast"), 0.01), move(onBody("flag"), 0.03), turn(20)]),
    ]);
    assert.deepEqual(frames.map(({ targets }) => targets.map(({ statement, target }) => [statement, target])), [
      [[FIRST, 0], [FIRST, 1], [FIRST + 1, 1], [FIRST + 1, 2]],
      [[FIRST + 1, 0]],
    ]);
    const flagAt = (second: number) => movedAt(frames, second, "right").find(({ at }) => Math.abs(at.position.x - 1) < 0.5)!;
    for (const [second, height, degrees] of [[0.5, 0.02, 10], [1.5, 0.05, 30], [3, 0.03, 20]] as const) {
      const { at } = flagAt(second);
      near(at.position.y, height, distance / 8, `the height at ${second} s`);
      near((2 * Math.asin(at.rotation.z) * 180) / Math.PI, degrees, angle / 8, `the turn at ${second} s`);
    }
    // The one that lasts asks for it when the first one is over, and at a common second the first one does.
    assert.deepEqual([1, 2, 3].map((second) => [flagAt(second).statement, flagAt(second).target]), [[FIRST, 0], [FIRST, 0], [FIRST + 1, 1]]);
  });

  test("two directions on bodies with disjoint lives both move the same target", () => {
    const flag = onBody("flag");
    const early = shake("high", "begin", "one", [move(flag, 0.02, onBody("early"))]);
    const late = shake("low", "two", "end", [move(flag, -0.03, onBody("late"))]);
    for (const additions of [[early, late], [late, early]]) {
      const rows = ["flag", "early", "late"].map((id) => placeBody(id, createRowRig(id, ["low"]), {}, true));
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "disjoint", end: atMoment("end"),
        bodies: [rows[0]!, { ...rows[1]!, exists: spanOf(atMoment("begin"), atMoment("one")) },
          { ...rows[2]!, exists: spanOf(atMoment("two"), atMoment("end")) }],
        statements: [momentAt("begin", 0), momentAt("one", 1), momentAt("two", 2), momentAt("end", 4), ...additions],
      });
      const pieces = [LIFE, { start: 0, end: 1 }, { start: 2, end: 4 }].map((interval, body) => ({
        body, interval, holder: -1, coordinates: [null], still: new Float64Array(1),
        place: standCurve("place", [0, 0, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      }));
      const frames = wantedFrames(timed, { pieces, added: layAdded(timed, pieces, null) });
      assert.deepEqual(movedAt(frames, 1.5, "right"), []);
      for (const [second, y] of [[0.5, 0.02], [3, -0.03]] as const) {
        const moved = movedAt(frames, second, "right");
        assert.equal(moved.length, 1);
        near(moved[0]!.at.position.y, y, distance / 8, "the available direction");
      }
    }
  });

  test("a turn only constrains the part of a shift that asks for it", () => {
    const flag = onBody("flag");
    const shift = shake("high", "begin", "two", [move(flag, 0.02)]);
    const turn = shake("around", "one", "end", [{ frame: flag, in: TRIAL_WORLD, turn: { x: 0, y: 0, z: 20 } }]);
    for (const additions of [[shift, turn], [turn, shift]]) {
      const { frames } = ask(additions);
      for (const [time, side, moves, turns] of [
        [1, "left", true, false], [1, "right", true, true],
        [2, "left", true, true], [2, "right", false, true],
      ] as const)
        assert.deepEqual(movedAt(frames, time, side).map((one) => [one.shift, one.turn]), [[moves, turns]]);
    }
  });

  test("a shorter shift leaves neither its endpoint nor its speed on the other target", () => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "short", end: atMoment("end"),
      bodies: [placeBody("flag", createRowRig("flag", ["low"]), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 4),
        shake("base", "begin", "end", [move(onBody("flag"), 0.01)]),
        shake("brief", "begin", "end", [move(onBody("flag"), 0.03)]),
      ],
    });
    const rest = standCurve("place", [0, 0, 0], LIFE);
    const pieces = [{
      body: 0, interval: LIFE, holder: -1, place: rest,
      attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [null], still: new Float64Array(1),
    }];
    const added = layAdded(timed, pieces, null);
    const brief = lineCurve("place", 1, 2, [0, 0.02, 0], [0, 0.03, 0]);
    const frames = wantedFrames(timed, {
      pieces,
      added: { ...added, frames: added.frames.map((one) => one.addition === 3 ? { ...one, move: brief } : one) },
    });
    for (const [at, side, y, speed] of [
      [1, "left", 0.01, 0], [1, "right", 0.03, 0.01],
      [2, "left", 0.04, 0.01], [2, "right", 0.01, 0],
    ] as const) {
      const [placed] = movedAt(frames, at, side);
      near(placed!.at.position.y, y, distance / 8, "active shifts");
      near(placed!.velocity!.linear.y, speed, 1e-10, "one-sided rate");
    }
  });

  test("nothing is asked outside of its seconds", (): void => {
    const { frames } = ask([shake("shakes", "one", "two", [move(onBody("mast"), 0.02)])]);
    assert.deepEqual([0.5, 1, 2, 2.5].map((second) => movedAt(frames, second, "right").length), [0, 1, 1, 0]);
  });

  test("a frame swings on by the speed that it has as seen from the named axes", (): void => {
    const swing = (within: IAutoMovieFrameReference, ends: string = "end", share: number = 0.5): IAutoMovieStagingStatement => ({
      type: "addition", id: "overshoots", during: spanOf(atMoment("one"), atMoment(ends)), ramp: 0,
      law: { type: "decay", from: atMoment("one"), frequency: 1, damping: 0.5, start: "motion" },
      on: [{ type: "frame", frame: onBody("mast"), in: within, move: { x: 1, y: 1, z: share } }],
    });
    const { frames, told } = ask([swing(onBody("flag"))]);
    assert.deepEqual(told, []);
    // It goes 1 m in a second along Z, of which the factor takes a half.
    const [fades, turns] = [Math.PI, Math.PI * Math.sqrt(3)];
    for (const second of [1, 1.2, 1.5, 2, 3]) {
      const [moved] = movedAt(frames, second, "right");
      const since: number = second - 1;
      const { position } = moved!.at;
      [[position.x, 0], [position.y, 0], [position.z, second + (0.5 * Math.exp(-fades * since) * Math.sin(turns * since)) / turns]]
        .forEach(([value, expected], axis) => near(value!, expected!, distance, `axis ${axis} at ${second} s`));
    }

    // In its own axes it rests, and an addition that ends too early lets it jump.
    const own = ask([swing(onBody("mast"))]);
    assert.deepEqual([own.frames.length, own.told.map(({ kind, value }) => [kind, value])], [0, [["conflict", 0]]]);
    const early = ask([swing(TRIAL_WORLD, "two", 2)]);
    assert.equal(early.frames.length, 1);
    assert.deepEqual(early.told.map(({ kind }) => kind), ["conflict"]);
  });

  test("a frame that has no place is told, and the others are moved", (): void => {
    const { frames, told } = ask([shake("lost", "one", "two", [move(onBody("mast"), 0.02)]), shake("shakes", "one", "two", [move(onBody("flag"), 0.02)])], [1]);
    assert.deepEqual(frames.map(({ targets }) => targets.map(({ statement }) => statement)), [[FIRST + 1]]);
    assert.deepEqual([...new Set(told.map(({ segments }) => segments.slice(0, 2).join("/")))], [`statements/${FIRST}`]);
  });
});
