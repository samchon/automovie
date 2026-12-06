import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanDanceFootKey } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { DANCE_FOOTWORK_BRUSH } from "./DANCE_FOOTWORK_BRUSH";
import { danceFootworkFoot } from "./danceFootworkFoot";

describe("danceFootworkFoot", () => {
  test("classifies plant, pivot, brush strike and zero-clearance floor slide contacts and interpolates key placements", async () => {
    const body = await humanFixtureBody("m-average");
    const identity = AutoMovieEngineQuaternion.identity();
    const startPlace = {
      ankle: { x: 0.1, y: 0.08, z: 0 },
      rotation: identity,
      toes: 0,
    };
    const slidePlace = {
      ankle: { x: 0.1, y: 0.08, z: 0.3 },
      rotation: identity,
      toes: 0,
    };
    const brushPlace = {
      ankle: { x: 0.1, y: 0.08, z: 0.5 },
      rotation: identity,
      toes: 0,
    };
    const pivotPlace = {
      ankle: { x: 0.1, y: 0.08, z: 0.7 },
      rotation: identity,
      toes: 0,
    };
    const keys: readonly IAutoMovieMotionHumanDanceFootKey[] = [
      { time: 0, leave: 0.5, place: startPlace, bears: true, clearance: 0 },
      { time: 1.0, leave: 1.2, place: slidePlace, bears: true, clearance: 0 },
      { time: 1.5, leave: 1.5, place: brushPlace, bears: false, clearance: 0.03 },
      {
        time: 1.8,
        leave: 2.0,
        place: pivotPlace,
        hold: () => pivotPlace,
        bears: true,
        clearance: 0.04,
      },
    ];

    const foot = danceFootworkFoot(body, "left", keys, 2.0, { kind: "ground" });
    const summary = foot.contacts.map((c) => [c.kind, c.start, c.end]);

    assert.deepEqual(summary, [
      ["plant", 0, 0.25],
      ["plant", 0.5, 0.6],
      ["strike", (1.5 - DANCE_FOOTWORK_BRUSH) / 2, (1.5 + DANCE_FOOTWORK_BRUSH) / 2],
      ["pivot", 0.9, 1],
      ["bear", 0.25, 0.5],
    ]);
    assert.deepEqual(foot.placed(0.25).ankle, startPlace.ankle);
    // Midpoint of minimum-jerk share(0.5) = 0.5 between z = 0 and z = 0.3.
    assert.ok(Math.abs(foot.placed(0.75).ankle.z - 0.15) <= 1e-9);
    assert.deepEqual(foot.placed(1.9).ankle, pivotPlace.ankle);
  });
});
