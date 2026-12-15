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

test("shares a target pose across source parts only within one frame reading", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const frame: IEnteringFrame = prepareEnteringFrame(body.tangle)(
    prepareHumanColliderPlacement(body)(
      body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose),
    ),
  );
  const first = body.tangle.parts[0]!;
  const target = frame.placed[0]!;
  let bindings: number = 0;
  const into: IEnteringFrame = {
    centres: [frame.centres[0]!],
    placed: [{
      ...target,
      get pose(): IEnteringFrame["placed"][number]["pose"] {
        ++bindings;
        return target.pose;
      },
    }],
  };
  // The target's bounding sphere meets both source segments. Their
  // probes lie far outside it, so only binding the target reads its pose.
  const source = {
    ...first,
    centre: { x: 0, y: 0, z: 0 },
    radius: 5,
    extent: 5,
    surface: 1,
    probes: [{ x: 5, y: 0, z: 0 }],
  };
  const from: IEnteringFrame = {
    centres: [frame.centres[0]!, frame.centres[0]!],
    placed: [target, target],
  };
  const read: ReturnType<typeof prepareEnteringReadings> = prepareEnteringReadings(
    { ...body.tangle, parts: [source, source] },
    { ...body.tangle, parts: [first] },
  );
  assert.deepEqual(read(from, into).map((r) => r.depth), [0, 0]);
  assert.equal(bindings, 1);
  assert.deepEqual(read(from, into).map((r) => r.depth), [0, 0]);
  assert.equal(bindings, 2);
});
