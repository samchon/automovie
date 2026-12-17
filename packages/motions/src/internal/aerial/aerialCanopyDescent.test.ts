import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAerial } from "../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { aerialCanopyDescent } from "./aerialCanopyDescent";

describe("aerialCanopyDescent", (): void => {
  test("A canopy that cannot finish inflating keeps the airborne descent prefix short of the decisive touchdown", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    // A 1 m trigger over a 2400 m drop leaves no room for a 1.2 s inflation.
    const result: ReturnType<typeof aerialCanopyDescent> = aerialCanopyDescent(
      motionActionContext<AutoMovieMotionHumanAerial.ICanopyDescent>(
        body,
        { drag: 0.5, canopy: { height: 1, drag: 35, inflation: 1.2 } },
        { at: { x: 0, y: 2400, z: 0 }, base: { kind: "airborne" }, supports: [] },
      ),
    );
    assert.equal(readMotionFinding(result).axis, "canopy.height");
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.value.decisive, undefined);
    assert.ok(result.value.end > 0);
    assert.ok(!result.value.events.some(({ name }: IAutoMovieMotionEvent): boolean => name === "touchdown"));
    assert.equal(result.value.contacts.length, 0);
  });
});
