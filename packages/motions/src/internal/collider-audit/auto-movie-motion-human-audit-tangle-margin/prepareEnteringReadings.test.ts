import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IEnteringFrame } from "./IEnteringFrame";
import type { IReading } from "./IReading";
import { prepareEnteringFrame } from "./prepareEnteringFrame";
import { prepareEnteringReadings } from "./prepareEnteringReadings";

test("binds a sparse pair subset once and preserves original indices for each frame", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const frame: IEnteringFrame = prepareEnteringFrame(body.tangle)(
    prepareHumanColliderPlacement(body)(
      body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose),
    ),
  );
  const count: number = body.tangle.parts.length;
  // Two pairs from row zero, then the first pair from row one.
  const selected: number[] = [1, count - 1, count];
  let bindings: number = 0;
  const read: ReturnType<typeof prepareEnteringReadings> =
    prepareEnteringReadings(body.tangle, body.tangle, (index: number): boolean => {
      ++bindings;
      return selected.includes(index);
    });
  const prepared: number = bindings;
  assert.ok(prepared > 0);
  for (const skip of selected) {
    const seen: number[] = [];
    const readings: IReading[] = read(frame, frame, (index: number): boolean => {
      seen.push(index);
      return index !== skip;
    });
    assert.deepEqual(seen, selected);
    assert.deepEqual(
      readings.map((reading: IReading): number => reading.index),
      selected.filter((index: number): boolean => index !== skip),
    );
  }
  assert.equal(bindings, prepared);
});
