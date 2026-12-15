import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { Depths } from "./Depths";
import type { EnteringPair } from "./EnteringPair";
import type { IEnteringFrame } from "./IEnteringFrame";
import type { IReading } from "./IReading";
import { prepareEnteringFrame } from "./prepareEnteringFrame";
import { prepareEnteringPairWith } from "./prepareEnteringPairWith";

test("uses probe room alone for a clear direction and confirms a positive depth", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const frame: IEnteringFrame = prepareEnteringFrame(body.tangle)(
    prepareHumanColliderPlacement(body)(
      body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose),
    ),
  );
  const index: number = body.tangle.parts.findIndex((part) => part.probes.length > 0 && part.radius > 0);
  // The two segment spheres coincide. Move every probe from 2 mm outside
  // the target sphere to 1 mm inside the solid.
  let depth: number = 0;
  let separation: number = 0;
  let checks: number = 0;
  let recorded: number = 0;
  const target: Depths = () => (probes: readonly IAutoMovieVector3[], _, room): Float64Array => {
    room!.fill(depth === 0 ? -0.002 : 0.003);
    return new Float64Array(probes.length).fill(depth);
  };
  const read: EnteringPair = prepareEnteringPairWith(
    body.tangle, index, body.tangle, index, target, (): number => {
      ++checks;
      return separation;
    },
    (): number => recorded,
  );
  const outside: IReading = read(frame, frame);
  assert.equal(outside.pair, undefined);
  assert.equal(outside.base, 0.002);
  assert.equal(checks, 0);
  depth = 0.001;
  const inside: IReading = read(frame, frame);
  assert.equal(inside.pair?.depth, depth);
  assert.equal(checks, 1);
  // Equal and smaller depths cannot improve the first witness. Their
  // probe margins still bound the travel to the next possible improvement.
  recorded = depth;
  const tied: IReading = read(frame, frame);
  assert.equal(tied.pair, undefined);
  assert.equal(tied.base + recorded, 0);
  depth /= 2;
  const shallower: IReading = read(frame, frame);
  assert.equal(shallower.pair, undefined);
  assert.equal(shallower.base + recorded, depth);
  assert.equal(checks, 1);
  depth = 2 * recorded;
  // A certified gap takes precedence over a contradictory probe reading.
  separation = 0.003;
  const apart: IReading = read(frame, frame);
  assert.equal(apart.pair, undefined);
  assert.equal(apart.base, separation);
  assert.equal(apart.apart, true);
  assert.equal(checks, 2);
  separation = 0;
  assert.equal(read(frame, frame).pair?.depth, depth);
  assert.equal(checks, 3);
});
