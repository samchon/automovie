import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCollapse,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { collapse } from "./collapse";

describe("collapse", (): void => {
  test("binds the physical window to each shape's own down instant and fresh incoming cuts", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const shapes: readonly IAutoMovieMotionHumanCollapse.IParams[] = [
      { direction: "inPlace", hold: 0.5 },
      { direction: "inPlace", sag: 0.3, hold: 0.5 },
      { direction: "forward", side: "left", hold: 0.5 },
      { direction: "forward", side: "left", sag: 0.3, hold: 0.5 },
      { direction: "backward", side: "right", tone: "protective", hold: 0.5 },
      { direction: "sideways", side: "right", tone: "protective", sag: 0.3, hold: 0.5 },
    ];
    for (const params of shapes) {
      const first: IAutoMovieMotionHumanPrepared = requireMotionValue(collapse(
        motionActionContext<IAutoMovieMotionHumanCollapse.IParams>(body, params),
      ));
      const second: IAutoMovieMotionHumanPrepared = requireMotionValue(collapse(
        motionActionContext<IAutoMovieMotionHumanCollapse.IParams>(body, params),
      ));
      const down: number | undefined = first.events.find(({ name }: IAutoMovieMotionEvent): boolean => name === "down")?.time;
      assert.ok(down !== undefined && down > 0);
      assert.equal(first.physical, true);
      assert.equal(first.decisive, "knees");
      assert.deepEqual(first.physicalWindow, { start: 0, end: down });
      assert.ok(Math.abs(first.end - (down + 0.5)) <= 1e-9);
      assert.ok(first.accepts?.any !== undefined);
      assert.deepEqual(second.accepts, first.accepts);
      assert.notEqual(second.accepts, first.accepts);
    }
  });

  test("a sag lengthens the clock before the knees without moving the hold", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const still: IAutoMovieMotionHumanPrepared = requireMotionValue(collapse(
      motionActionContext<IAutoMovieMotionHumanCollapse.IParams>(body, { direction: "inPlace", hold: 1 }),
    ));
    const sagging: IAutoMovieMotionHumanPrepared = requireMotionValue(collapse(
      motionActionContext<IAutoMovieMotionHumanCollapse.IParams>(body, { direction: "inPlace", sag: 0.4, hold: 1 }),
    ));
    const knees: (prepared: IAutoMovieMotionHumanPrepared) => number = (prepared: IAutoMovieMotionHumanPrepared): number =>
      prepared.events.find(({ name }: IAutoMovieMotionEvent): boolean => name === "knees")!.time;
    assert.ok(Math.abs(knees(sagging) - knees(still) - 0.4) <= 1e-9);
    assert.ok(Math.abs(sagging.end - still.end - 0.4) <= 1e-9);
  });

  test("refuses the sag before the hold and reads no entry, draw or clock input", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams> =
      motionActionContext<IAutoMovieMotionHumanCollapse.IParams>(body, { sag: -0.1, hold: -1 });
    const guarded: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams> = {
      ...context,
      get entry(): never {
        throw new Error("a refused sag must not read the entry");
      },
      get skill(): never {
        throw new Error("a refused sag must not read the skill");
      },
      random: (): never => {
        throw new Error("a refused sag must not draw");
      },
    };
    const result: ReturnType<typeof collapse> = collapse(guarded);
    assert.equal(result.value, null);
    assert.partialDeepStrictEqual(readMotionFinding(result), {
      kind: "parameter", axis: "sag", value: -0.1,
    });
  });
});
