import type {
  IAutoMovieMark,
  IAutoMovieMotionHumanMotionCaptureOverlays,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { markMotionCaptureCase } from "./markMotionCaptureCase";

test("draws ordered world-space trails and targets with one legend entry per color", () => {
  const overlays: IAutoMovieMotionHumanMotionCaptureOverlays = {
    trails: [
      {
        color: 0xd04040,
        points: [{ x: -1, y: 2, z: 3 }, { x: 4, y: 0, z: -2 }],
      },
      { color: 0x000a0b, points: [] },
      { color: 0x2040d0, points: [{ x: 1, y: 0, z: 0 }] },
    ],
    targets: [
      { at: { x: 2, y: 0, z: 0 }, radius: 0.05, color: 0xd04040 },
      { at: { x: 3, y: 0, z: 0 }, radius: 0.05, color: 0x000a0b },
    ],
    drift: [],
  };
  const expected: IAutoMovieMark[] = [
    {
      path: "case/trail/0",
      kind: "case/d04040",
      label: "trail and target d04040",
      color: 0xd04040,
      shape: { type: "polyline", points: [-1, 2, 3, 4, 0, -2], closed: false },
      anchor: null,
      flagged: false,
    },
    {
      path: "case/trail/2",
      kind: "case/2040d0",
      label: "trail 2040d0",
      color: 0x2040d0,
      shape: { type: "points", points: [1, 0, 0] },
      anchor: null,
      flagged: false,
    },
    {
      path: "case/target/0",
      kind: "case/d04040",
      label: "trail and target d04040",
      color: 0xd04040,
      shape: { type: "points", points: [2, 0, 0] },
      anchor: null,
      flagged: false,
    },
    {
      path: "case/target/1",
      kind: "case/000a0b",
      label: "target 000a0b",
      color: 0x000a0b,
      shape: { type: "points", points: [3, 0, 0] },
      anchor: null,
      flagged: false,
    },
  ];
  assert.deepEqual(markMotionCaptureCase(overlays), expected);
});

test("flags only drift strictly above the limit and keeps sample order in each mark", () => {
  const overlays: IAutoMovieMotionHumanMotionCaptureOverlays = {
    trails: [],
    targets: [],
    drift: [
      { limit: 0.005, samples: [] },
      {
        limit: 0.005,
        samples: [
          { at: { x: 1, y: 0, z: 0 }, drift: 0.006 },
          { at: { x: 2, y: 0, z: 0 }, drift: 0.004 },
          { at: { x: 3, y: 0, z: 0 }, drift: 0.005 },
          { at: { x: 4, y: 0, z: 0 }, drift: 0.009 },
        ],
      },
    ],
  };
  const expected: IAutoMovieMark[] = [
    {
      path: "case/drift/1/within",
      kind: "case/drift",
      label: "drift",
      color: 0x7b4fa8,
      shape: { type: "points", points: [2, 0, 0, 3, 0, 0] },
      anchor: null,
      flagged: false,
    },
    {
      path: "case/drift/1/beyond",
      kind: "case/drift",
      label: "drift",
      color: 0x7b4fa8,
      shape: { type: "points", points: [1, 0, 0, 4, 0, 0] },
      anchor: null,
      flagged: true,
    },
  ];
  assert.deepEqual(markMotionCaptureCase(overlays), expected);
});
