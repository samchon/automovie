import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanHeadTilt } from "@automovie/interface";

import { requireMotionValue } from "../test/motions/requireMotionValue";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { everydayHeadTilt } from "./everydayHeadTilt";

describe("everydayHeadTilt", (): void => {
  test("lasts the authored seconds, 0.9 when absent, as an overlay", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, seconds] of [
      [{ degrees: 12 }, 0.9],
      [{ degrees: -20, duration: 1.5 }, 1.5],
    ] as const) {
      const motion: NonNullable<ReturnType<typeof everydayHeadTilt>["value"]> =
        requireMotionValue(everydayHeadTilt(motionActionContext<IAutoMovieMotionHumanHeadTilt>(body, params)));
      assert.equal(motion.overlay, true);
      assert.ok(nclose(motion.end, seconds), `${motion.end}`);
      const relax: (typeof motion.events)[number] | undefined =
        motion.events.find((event: (typeof motion.events)[number]): boolean => event.name === "relax");
      assert.ok(relax !== undefined && nclose(relax.time, (seconds * 2) / 3, 1e-9), "the tilt relaxes after two thirds");
    }
  });

  test("binds fresh keyed cut tables in both directions for each occurrence", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    function prepare(): NonNullable<ReturnType<typeof everydayHeadTilt>["value"]> {
      return requireMotionValue(everydayHeadTilt(motionActionContext<IAutoMovieMotionHumanHeadTilt>(body, { degrees: 12 })));
    }
    const first: NonNullable<ReturnType<typeof everydayHeadTilt>["value"]> = prepare();
    const second: NonNullable<ReturnType<typeof everydayHeadTilt>["value"]> = prepare();
    for (const cuts of [first.interrupts, first.accepts!]) {
      assert.equal(Object.getPrototypeOf(cuts), null);
      assert.ok((cuts.any?.length ?? 0) > 0);
    }
    assert.notEqual(second.interrupts, first.interrupts);
    assert.notEqual(second.accepts, first.accepts);
  });

  test("refuses a tilt beyond 20 degrees and a stroke shorter than 0.6 s on their axes", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, axis] of [
      [{ degrees: 21 }, "degrees"],
      [{ degrees: -25 }, "degrees"],
      [{ degrees: 5, duration: 0.5 }, "seconds"],
    ] as const) {
      const result: ReturnType<typeof everydayHeadTilt> =
        everydayHeadTilt(motionActionContext<IAutoMovieMotionHumanHeadTilt>(body, params));
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]?.axis, axis);
    }
  });
});
