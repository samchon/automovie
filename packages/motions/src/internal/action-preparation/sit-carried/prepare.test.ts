import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepare } from "./prepare";

test("a seated anchor owns only its held root while the foot keeps following the stirrup", () => {
  function frame(x: number): IAutoMovieRigidTransform {
    return {
      position: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const reads: string[] = [];
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: { subject: "carrier", frame: frame(0), points: {} },
    frame: () => frame(0),
    prepareSite: (id: string) => (t: number) => {
      reads.push(id);
      return { success: true, value: frame((id === "seat" ? 2 : 3) * t) };
    },
  };
  const held: IAutoMovieMotionHumanPosture = {
    root: frame(0).position, yaw: 0, pitch: 0, roll: 0, joints: {},
    limbs: { leftLeg: { point: frame(0).position, bend: frame(1).position } },
  };
  const place = prepare(
    { prop: () => reader, offset: 0 },
    { at: frame(0).position, yaw: 0, carrier: "carrier", point: "seat" },
    3,
    [{
      part: "leftFoot", kind: "plant", start: 0, end: 1,
      support: { kind: "prop", subject: "carrier", point: "stirrup" },
    }],
    held,
  );
  reads.length = 0;
  for (const t of [2, 3, 2]) {
    const posture: IAutoMovieMotionHumanPosture = place(held, t);
    assert.equal(posture.limbs.leftLeg?.point.x, 3 * t);
  }
  assert.deepEqual(reads, ["stirrup", "stirrup", "stirrup"]);
  // A climbing posture still follows both sites, even at the same instant.
  assert.equal(place({ ...held }, 2).root.x, 4);
  assert.deepEqual(reads.slice(3), ["stirrup", "seat"]);
});
