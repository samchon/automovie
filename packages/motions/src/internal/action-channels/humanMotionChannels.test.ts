import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanMotionChannels } from "./humanMotionChannels";

/** A constant curve of the given width. */
function still(width: 1 | 3 | 4): IAutoMovieMotionHumanPreparedCurve {
  return {
    times: [0],
    width,
    degree: 0,
    coefficients: width === 4 ? [0, 0, 0, 1] : Array.from({ length: width }, (): number => 0),
  };
}

test("lists each driven channel once, in the order the tracks first drive it", () => {
  const arm: IAutoMovieMotionHumanPreparedTrack = {
    type: "limb",
    start: 0,
    end: 1,
    limb: "rightArm",
    position: still(3),
    rotation: still(4),
    swivel: still(1),
    twist: still(1),
  };
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
    arm,
    { type: "goals", start: 0, end: 1, of: "partner", slot: 0 },
    {
      type: "aim",
      start: 0,
      end: 1,
      input: "gaze",
      chain: [
        { bone: "spine", weight: 0.5 },
        { bone: "head", weight: 0.5 },
      ],
      axis: { x: 0, y: 0, z: 1 },
    },
    {
      type: "compression",
      start: 0,
      end: 1,
      bone: "chest",
      point: { x: 0, y: 0, z: 0 },
      inward: { x: 0, y: 0, z: -1 },
      depth: still(1),
    },
    { type: "root", start: 0, end: 1, position: still(3), rotation: still(4) },
    arm,
  ];
  assert.deepEqual(humanMotionChannels({ tracks }), [
    "rightArm",
    "trunk",
    "head",
    "root",
  ]);
  assert.deepEqual(humanMotionChannels({ tracks: [] }), []);
});
