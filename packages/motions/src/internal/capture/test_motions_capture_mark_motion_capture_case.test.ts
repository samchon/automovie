import type { IAutoMovieMark } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import {
  markMotionCaptureCase,
} from "./markMotionCaptureCase";

export function test_motions_capture_mark_motion_capture_case(): void {
  const marks: IAutoMovieMark[] = markMotionCaptureCase({
    trails: [
      {
        color: 0xd04040,
        points: [
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 1, z: 1 },
        ],
      },
      { color: 0x40d040, points: [] },
      { color: 0x2040d0, points: [{ x: 1, y: 0, z: 0 }] },
    ],
    targets: [{ at: { x: 2, y: 0, z: 0 }, radius: 0.05, color: 0xd04040 }],
    drift: [
      {
        limit: 0.005,
        samples: [
          { at: { x: 0, y: 0, z: 0 }, drift: 0.001 },
          { at: { x: 0, y: 0, z: 1 }, drift: 0.009 },
        ],
      },
    ],
  });
  assert.deepEqual(
    marks.map((m: IAutoMovieMark): unknown[] => [
    m.path,
    m.kind,
    m.label,
    m.color,
    m.shape,
    m.flagged,
]),
    [
    [
        "case/trail/0",
        "case/d04040",
        "trail and target d04040",
        0xd04040,
        { type: "polyline", points: [0, 1, 0, 0, 1, 1], closed: false },
        false,
    ],
    [
        "case/trail/2",
        "case/2040d0",
        "trail 2040d0",
        0x2040d0,
        { type: "points", points: [1, 0, 0] },
        false,
    ],
    [
        "case/target/0",
        "case/d04040",
        "trail and target d04040",
        0xd04040,
        { type: "points", points: [2, 0, 0] },
        false,
    ],
    [
        "case/drift/0/within",
        "case/drift",
        "drift",
        0x7b4fa8,
        { type: "points", points: [0, 0, 0] },
        false,
    ],
    [
        "case/drift/0/beyond",
        "case/drift",
        "drift",
        0x7b4fa8,
        { type: "points", points: [0, 0, 1] },
        true,
    ],
],
    "the marks",
  );
}
