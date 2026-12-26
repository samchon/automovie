import type { IAutoMovieResolvedFrameFixed, IAutoMovieStagingMeetingSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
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

  test("lays nothing where both part at once or nothing can give way", (): void => {
    for (const found of [{ outside: "a", until: 1 + TRIAL_SETTING.tolerance.time / 2 }, { until: null }] as const) {
      const { timed, laid } = append({}, found);
      assert.equal(laid.staging, timed.staging);
      assert.deepEqual(laid.touches.map(({ relation, outside }) => [relation, outside]), [[-1, undefined]]);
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
