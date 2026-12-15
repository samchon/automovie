import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IHumanGloveProbe } from "./IHumanGloveProbe";
import { prepareHumanGloveStalls } from "./prepareHumanGloveStalls";

test("insertion retries share topology but follow the displayed hand and deformed stalls", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const bones: AutoMovieHumanoidBone[] = [
    "rightThumbDistal", "rightIndexDistal", "rightMiddleDistal", "rightRingDistal", "rightLittleDistal",
  ];
  const points: IAutoMovieVector3[] = [];
  const faces: number[] = [];
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const local: IAutoMovieRigidTransform = { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  // Each finger lies one quarter metre inside its own square pyramid.
  function stall(slot: number): number[] {
    const x: number = 3 * slot;
    const start: number = points.length;
    points.push(
      { x: x - 1, y: -1, z: 0 }, { x: x + 1, y: -1, z: 0 },
      { x: x + 1, y: 1, z: 0 }, { x: x - 1, y: 1, z: 0 }, { x, y: 0, z: 1 },
    );
    for (let i: number = 0; i < 4; ++i)
      faces.push(start + i, start + (i + 1) % 4, start + 4);
    return [start, start + 1, start + 2, start + 3];
  }
  let reads: number = 0;
  const indices: number[] = new Proxy(faces, {
    get(target: number[], key: string | symbol, receiver: unknown): unknown {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  let placements: number = 0;
  let fingerBindings: number = 0;
  const result: ReturnType<typeof prepareHumanGloveStalls> = prepareHumanGloveStalls({
    stalls: { thumb: stall(0), index: stall(1), middle: stall(2), ring: stall(3), little: stall(4) },
    side: "right", body, indices, clearance: points,
    fingers: [{
      type: "joint", bone: "rightIndexDistal", start: 0, end: 1, blend: "replace",
      get angles(): IAutoMovieMotionHumanPreparedCurve {
        ++fingerBindings;
        return { degree: 0, width: 3, times: [0], coefficients: [0, 0, 0] };
      },
    }],
    samples: [{ time: 0, points }, { time: 1, points }],
    probes: bones.map((bone: AutoMovieHumanoidBone, slot: number): IHumanGloveProbe => ({
      bone, slot, shape: bone, digit: true, corners: [origin], local, lever: 0,
      bounds: () => ({ min: origin, max: origin }),
    })),
    place(posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform[] {
      ++placements;
      return bones.map((_: AutoMovieHumanoidBone, slot: number): IAutoMovieRigidTransform => ({
        position: { x: 3 * slot, y: 0, z: posture === pose ? 0.25 : -0.25 },
        rotation: local.rotation,
      }));
    },
    palm: origin, axis: { x: 0, y: 0, z: 1 }, offset: 2, clear: 0,
  });
  assert.ok(result.success);
  const assigned: NonNullable<typeof result.value> = result.value;
  assert.ok(reads > 0);
  reads = 0;
  assert.equal(assigned.admitClear(pose, 0), undefined);
  assert.equal(assigned.admitClear({ ...pose }, 0.5)?.[0]?.location?.filmTime, 2.5);
  points[4]!.z = 0.125;
  assert.equal(assigned.admitClear(pose, 0)?.[0]?.value, "thumb");
  points[4]!.z = 1;
  assert.equal(assigned.admitClear(pose, 0), undefined);
  assert.equal(placements, 4);
  const displayed: IAutoMovieRigidTransform[] = bones.map(
    (_: AutoMovieHumanoidBone, slot: number): IAutoMovieRigidTransform => ({
      position: { x: 3 * slot, y: 0, z: 0.25 }, rotation: local.rotation,
    }),
  );
  assert.equal(assigned.admitClear(pose, 0, displayed), undefined);
  assert.equal(placements, 4);
  assert.equal(fingerBindings, 0);
  for (let angle: number = 0; angle < 8; ++angle)
    assert.equal(assigned.certifyPassage([], (): IAutoMovieMotionHumanPosture => pose, 0), undefined);
  assert.equal(placements, 12);
  // One reader for joint admissibility and one for the swept travel bound.
  assert.equal(fingerBindings, 2);
  // Both sampled buffers now put the apex exactly on the thumb.
  points[4]!.z = 0.25;
  assert.match(assigned.certifyPassage([], (): IAutoMovieMotionHumanPosture => pose, 0)?.[0]?.reason ?? "",
    /lacks certified clearance/);
  points[4]!.z = 1;
  assert.equal(assigned.certifyPassage([], (): IAutoMovieMotionHumanPosture => pose, 0), undefined);
  assert.equal(reads, 0);
  assert.equal(fingerBindings, 2);
});

test("reports each invalid digit seam at the displayed clear cue", async () => {
  const result: ReturnType<typeof prepareHumanGloveStalls> = prepareHumanGloveStalls({
    stalls: {
      thumb: [0, 1, 2],
      index: [0, 1, 2],
      middle: [0, 1, 2],
      ring: [0, 1, 2],
      little: [0, 1, 2],
    },
    side: "right",
    body: await humanFixtureBody("m-average"),
    indices: [],
    clearance: [],
    samples: [],
    probes: [],
    place: () => {
      throw new Error("Invalid seams cannot reach posture placement.");
    },
    palm: { x: 0, y: 0, z: 0 },
    axis: { x: 0, y: 0, z: 1 },
    offset: 2,
    clear: 0.5,
  });
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.deepEqual(
    result.errors.map(({ axis, value, location }) => [axis, value, location?.filmTime]),
    ["thumb", "index", "middle", "ring", "little"].map((digit) => ["opening", digit, 2.5]),
  );
});
