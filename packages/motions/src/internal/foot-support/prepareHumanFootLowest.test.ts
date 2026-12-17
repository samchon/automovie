import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMotionDemand } from "../motion-compiler/demand/prepareMotionDemand";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanFootLowest } from "./prepareHumanFootLowest";
import { prepareHumanFootSole } from "./prepareHumanFootSole";
import { prepareHumanFootSwing } from "./prepareHumanFootSwing";

test("vertical sole projection matches the complete tilted outline and keeps borrowed sockets live", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const heel: IAutoMovieVector3 = body.surfaces.sockets.heelLeft.point;
  let depth: number = 0;
  let reads: number = 0;
  const profile: IAutoMovieMotionHumanBody = {
    ...body,
    surfaces: {
      ...body.surfaces,
      sockets: {
        ...body.surfaces.sockets,
        heelLeft: {
          ...body.surfaces.sockets.heelLeft,
          point: { ...heel, get y(): number { ++reads; return heel.y - depth; } },
        },
      },
    },
  };
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const placed: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: -0, y: 0.06, z: 0 },
    rotation: turn(0),
  };
  const end: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0, y: 0.08, z: 0.4 },
    rotation: turn(-20),
  };
  const full: ReturnType<typeof prepareHumanFootSole> = prepareHumanFootSole(profile, "left");
  const height: ReturnType<typeof prepareHumanFootLowest> = prepareHumanFootLowest(profile, "left", "materialized");
  const fit: ReturnType<typeof prepareHumanFootSwing> =
    prepareHumanFootSwing(profile, "left", placed, end, 0.06, 0, prepareMotionDemand());
  const live: typeof fit = prepareHumanFootSwing(profile, "left", placed, end, 0.06);
  const original: IAutoMovieMotionHumanFoot.IPlacement = fit(0.5);
  const before: number = original.ankle.y;
  original.rotation.w = 0;
  for (const shift of [0.03, 0, 0.01, 0]) {
    depth = shift;
    const previous: number = reads;
    const foot: typeof placed = fit(0.5);
    const active: number = reads - previous;
    assert.ok(active > 0);
    const expected: typeof placed = live(0.5);
    assert.equal(reads - previous, 2 * active);
    // Identical quaternion products, translation order and reduction in metres.
    // Reusing an interpolation must preserve every bit of the original result.
    assert.equal(foot.ankle.y, expected.ankle.y);
    assert.equal(foot.rotation.w, expected.rotation.w);
    assert.equal(foot.ankle.y === before, shift === 0);
    for (const y of [-0, 0, Number.MIN_VALUE, -Number.MAX_VALUE])
      for (const degrees of [0, -60, 90, 180]) {
        const rotated: typeof placed = { ankle: { x: 0, y, z: 0 }, rotation: turn(degrees) };
        assert.equal(height(rotated), Math.min(...full(rotated).map((point: IAutoMovieVector3): number => point.y)));
      }
  }
});
