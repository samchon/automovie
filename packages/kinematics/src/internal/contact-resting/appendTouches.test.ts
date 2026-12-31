import type { IAutoMovieResolvedFrameFixed, IAutoMovieStagingMeetingSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { AutoMovieKinematicsTouchFinding } from "../../services/AutoMovieKinematicsTouchFinding";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { momentKeys } from "../staging-opening/momentKeys";
import { addressKey } from "../staging-reading/addressKey";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IFoundTouch } from "./IFoundTouch";
import { appendTouches } from "./appendTouches";

describe("A touch of two solid links that lasts", (): void => {
  const on = (body: number, link: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link, site: -1, transform: TRIAL_ORIGIN });
  const [A, B] = [on(0, 1), on(1, 2)];

  test("keeps the point of the other side before the plane until the way is back", (): void => {
    // The normal leads from a to b. Read from b it leads down.
    for (const [outside, frames, y] of [["a", [A, B], 1], ["b", [B, A], -1]] as const) {
      const { timed, laid } = append({}, { outside, until: 2 });
      const [touch] = laid.touches;
      assert.equal(touch!.relation, -1);
      assert.equal(touch!.outside, timed.staging.statements.length);
      const goal = laid.staging.statements[touch!.outside!]!;
      assert.ok(goal.statement.type === "goal" && goal.statement.aim.type === "measure" && goal.statement.aim.measure.type === "distance");
      assert.deepEqual(goal.statement.aim.within, { least: 0 });
      assert.deepEqual(goal.statement.aim.measure.along, { x: 0, y, z: 0 });
      assert.deepEqual(goal.frames, frames);
      assert.deepEqual([goal.from, goal.to].map((moment) => laid.staging.moments[moment]!.second), [1, 2]);
      assert.equal(goal.rank, AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" }));
    }
    // Where both part at once, or where nothing can give way, there is only the push.
    for (const found of [{ outside: "a", until: 1 + TRIAL_SETTING.tolerance.time / 2 }, { until: null }] as const) {
      const { timed, laid } = append({}, found);
      assert.equal(laid.staging, timed.staging);
      assert.deepEqual(laid.touches.map(({ relation, outside }) => [relation, outside]), [[-1, undefined]]);
    }
  });

  test.each([8, 16])("laying and checking a named touch skips unused moments among %i keys", (count) => {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "named", end: atMoment("end"),
      bodies: [placeBody("a", rig), placeBody("b", rig, {}, true)],
      statements: [
        momentAt("begin", 0), ...Array.from({ length: count }, (_, i) => momentAt(`pin${i}`, i + 1)),
        momentAt("end", count + 1),
        { type: "meeting", id: "stops", during: spanOf(atMoment("begin")), a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "solid" } },
      ],
    });
    const { staging, schedule: { seconds } } = timed;
    const names = momentKeys(staging);
    const first = seconds.indexOf(1);
    const last = seconds.indexOf(count);
    assert.ok(first >= 0 && last > first);
    const meeting = addressKey(staging.statements.find(({ statement }) => statement.type === "meeting")!.address);
    const interval = { start: 0, end: count + 1 };
    const pieces = [0, 1].map((body) => ({
      body, interval, holder: -1,
      place: body ? standCurve("place", [0, 0, 0], interval) : {
        kind: "place" as const, width: 3 as const, times: Float64Array.of(0, interval.end),
        coefficients: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
      },
      attitude: standCurve("attitude", [0, 0, 0, 1], interval), coordinates: [], still: new Float64Array(0),
    }));
    const check = (moment: string, index: number) => {
      let reads = 0;
      const watched = {
        ...staging,
        moments: staging.moments.map((one) => ({ ...one, get side() { ++reads; return one.side; } })),
      };
      const touch: IFoundTouch = { meeting, moment, second: 0.5, until: null, outside: "a", a: on(0, 0), b: on(1, 0) };
      const touches = Array.from({ length: count }, () => touch);
      const laid = AutoMovieKinematicsTouchFinding.lay({
        ...timed, staging: watched, touches,
        leg: { second: 0, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] },
      });
      assert.ok(laid.success);
      const written = reads;
      reads = 0;
      const found = AutoMovieKinematicsTouchFinding.find({ ...timed, staging: watched }, {
        pieces, touches, measured: [], counts: new Map(), begin: 0, ends: () => Float64Array.of(interval.end, interval.end),
        write: () => null,
      });
      const from = staging.moments.length;
      assert.deepEqual(laid.value.touches.map(({ outside }) => laid.value.staging.statements[outside!]!.from),
        touches.map((_, i) => index < 0 ? from + i : index));
      assert.equal(laid.value.leg.passed.size, 0);
      if (index < 0) {
        const passed = AutoMovieKinematicsTouchFinding.lay({
          ...timed, touches,
          leg: { second: 0.5, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] },
        });
        assert.ok(passed.success);
        const added = momentKeys(passed.value.staging).slice(from);
        assert.deepEqual([...passed.value.leg.passed], added.map((key) => [key, 0.5]));
      }
      assert.deepEqual(found.open.map(({ remains }) => remains.value), touches.map(() => index < 0 ? 0.5 : seconds[index]));
      return [written, reads];
    };
    const actual = [check(names[first]!, first), check(names[last]!, last), check("absent", -1), check(names[first]!, first)];
    assert.deepEqual(actual, [first + 1, last + 1, names.length, first + 1].map((n) => [n, n]));
  });

  test("moves the joints of the side that the law lets move, and never a root", (): void => {
    // Link 1 hangs on the first hinge, link 2 on both.
    for (const [moves, by] of [["a", [[0, 0]]], ["b", [[1, 0], [1, 1]]], [undefined, []]] as const) {
      const { laid } = append(moves === undefined ? {} : { moves }, { outside: "a", until: null });
      const goal = laid.staging.statements[laid.touches[0]!.outside!]!;
      assert.deepEqual(goal.coordinates.flatMap(({ body, coordinates }) => Array.from(coordinates, (one) => [body, one])).sort(([, one], [, other]) => one! - other!), by);
      assert.ok(goal.statement.type === "goal");
      assert.equal(goal.statement.by?.length, moves === undefined ? undefined : by.length);
      assert.deepEqual(goal.statement.roots, []);
    }
  });

  /** Lay a touch at 1 s between the first link of one row of hinges and the second link of another one. */
  function append(
    law: Partial<IAutoMovieStagingMeetingSolid>,
    found: Pick<IFoundTouch, "until" | "outside">,
  ): { readonly timed: ITimed; readonly laid: ReturnType<typeof appendTouches> } {
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "rows", end: atMoment("end"),
      bodies: ["one", "other"].map((id) => placeBody(id, createRowRig(id, ["low", "high"]), {}, true)),
      statements: [
        momentAt("begin", 0), momentAt("end", 3),
        { type: "meeting", id: "stops", during: spanOf(atMoment("begin")), a: { bodies: ["one"] }, b: { bodies: ["other"] }, law: { type: "solid", ...law } },
      ],
    });
    const { address } = timed.staging.statements.find(({ statement }) => statement.type === "meeting")!;
    return { timed, laid: appendTouches(timed.staging, [{ meeting: addressKey(address), moment: null, second: 1, a: A, b: B, ...found }]) };
  }
});
