import type { IAutoMovieArticulatedRig, IAutoMovieJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareArticulatedTravelRanges } from "./prepareArticulatedTravelRanges";

describe("prepareArticulatedTravelRanges", () => {
  const rig = (
    joints: Readonly<Record<string, IAutoMovieJoint>>,
  ): IAutoMovieArticulatedRig<string> => ({
    id: "rig",
    bones: Object.entries({ frame: { type: "fixed" as const }, ...joints }).map(
      ([bone, joint]) => ({
        bone,
        parent: bone === "frame" ? null : "frame",
        rest: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joint,
      }),
    ),
  });
  const shaft: IAutoMovieJoint = { type: "continuous", axis: { x: 1, y: 0, z: 0 } };

  test("follows a chain of followers that lists its leader last", () => {
    const ranges = prepareArticulatedTravelRanges(
      rig({
        second: { ...shaft, coupling: { type: "ratio", leader: "first", ratio: -3 } },
        first: { ...shaft, coupling: { type: "ratio", leader: "drive", ratio: 2, offset: 1 } },
        drive: shaft,
        idle: shaft,
      }),
    )(new Map([["drive", { min: 0, max: 10 }]]));
    assert.deepEqual(ranges.get("first"), { min: 1, max: 21 });
    assert.deepEqual(ranges.get("second"), { min: -63, max: -3 });
    assert.deepEqual(ranges.get("idle"), { min: 0, max: 0 });
  });

  test("a driven slider turns its crank within its stroke", () => {
    const read = prepareArticulatedTravelRanges(
      rig({
        crank: shaft,
        slider: {
          type: "prismatic",
          axis: { x: 0, y: 1, z: 0 },
          limit: { type: "range", min: -9, max: 9 },
          coupling: { type: "crankSlider", leader: "crank", crank: 1, rod: 3, reversible: true },
        },
      }),
    );
    for (const min of [-2, -5]) {
      const ranges = read(new Map([["slider", { min, max: 0 }]]));
      for (const [link, least, greatest] of [["crank", 0, 180], ["slider", -2, 0]] as const) {
        assert.ok(Math.abs(ranges.get(link)!.min - least) < 1e-5);
        assert.ok(Math.abs(ranges.get(link)!.max - greatest) < 1e-5);
      }
    }
  });
});
