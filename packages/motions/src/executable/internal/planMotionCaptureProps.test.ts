import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionCaptureCase } from "./IMotionCaptureCase";
import type { IMotionCaptureProps } from "./IMotionCaptureProps";
import { planMotionCaptureProps } from "./planMotionCaptureProps";

test("keeps exact film samples when captions share a millisecond", () => {
  const body: IMotionCaptureProps.IBody = {
    bones: [{ bone: "probe", parent: null, position: [0, 0, 0], radius: 0.1, tip: [0, 1, 0] }],
    profile: {
      id: "probe", mass: 1, centerOfMass: { x: 0, y: 0, z: 0 },
      segments: [], joints: [], materials: [], provenance: "capture serialization test",
    },
  };
  function pose(time: number): IMotionCaptureProps.IPose {
    return {
      posed: [{
        bone: "probe", position: { x: time, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }],
    };
  }
  const capture: IMotionCaptureCase = {
    name: "probe",
    times: [
      { time: 0.1, label: "a" },
      { time: 0.05, label: "b" },
      { time: 0.0501, label: "c" },
    ],
    performers: [{ id: "a", body, pose }],
    trails: [{ color: 0x003300, points: [{ x: 0, y: 1, z: 2 }] }],
    ghosts: [{ id: "g", body, pose, opacity: 0.4, color: 0xff0000 }],
  };
  const props: IMotionCaptureProps = planMotionCaptureProps(capture, {
    width: 720,
    height: 720,
  });
  assert.deepEqual(props.times, [0.1, 0.05, 0.0501, 0, 1 / 32, 2 / 32, 3 / 32]);
  assert.deepEqual(props.instants, [{ time: 0.1, label: "a" }, { time: 0.05, label: "b / c" }]);
  assert.deepEqual(props.performers[0]?.poses.map(({ posed }) => posed[0]?.position.x), props.times);
  assert.deepEqual(props.marks[0]?.shape, { type: "points", points: [0, 1, 2] });
  assert.deepEqual(props.end, 4 / 32);
  assert.deepEqual(props.ghosts[0]!.opacity, 0.4);
});
