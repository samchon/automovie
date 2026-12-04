import { assert } from "../../../../../test/src/support/unit";

import {
  planMotionCaptureInstants,
} from "./planMotionCaptureInstants";

export function test_motions_capture_plan_motion_capture_instants(): void {
  assert.deepEqual(
    planMotionCaptureInstants([
    { time: 0, label: "start" },
    { time: 0.5, label: "grip" },
    { time: 0.5002, label: "release" },
    { time: 0.5001, label: "grip" },
    { time: 1.25, label: "end" },
]),
    [
    { time: 0, label: "start" },
    { time: 0.5, label: "grip / release" },
    { time: 1.25, label: "end" },
],
    "the instants",
  );
}
