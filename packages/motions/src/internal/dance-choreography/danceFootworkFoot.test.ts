import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { DANCE_FOOTWORK_BRUSH } from "./DANCE_FOOTWORK_BRUSH";
import { danceFootworkFoot } from "./danceFootworkFoot";

describe("danceFootworkFoot", () => {
  test("samples a slide without reading its arrival from the source again", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const place: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0.1, y: 0.08, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    };
    let reads: number = 0;
    function slide(arrival: number): ReturnType<typeof danceFootworkFoot> {
      return danceFootworkFoot(body, "left", [
        { time: 0, leave: 0.5, place, bears: true, clearance: 0 },
        {
          get time(): number {
            reads++;
            return arrival;
          },
          leave: 2,
          place: { ...place, ankle: { ...place.ankle, z: 0.3 } },
          bears: true,
          clearance: 0,
        },
      ], 2, { kind: "ground" });
    }
    const first: ReturnType<typeof danceFootworkFoot> = slide(1);
    const second: ReturnType<typeof danceFootworkFoot> = slide(1.5);
    assert.ok(reads > 0);
    reads = 0;
    for (const t of [1, 0.75, 1.5, 0.5, 0.75]) {
      const early: number = first.placed(t).ankle.z;
      const late: number = second.placed(t).ankle.z;
      if (t === 1) {
        assert.equal(early, 0.3);
        assert.ok(Math.abs(late - 0.15) < 1e-9);
      } else if (t === 0.75) assert.ok(early > late);
      else assert.equal(early, late);
    }
    assert.equal(reads, 0);
  });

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
