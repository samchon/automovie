import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPlayback,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRigidCarrierRead } from "./IRigidCarrierRead";
import type { RigidCarrierPoint } from "./RigidCarrierPoint";
import { adaptRigidCarrier } from "./adaptRigidCarrier";
import { bindRigidCarrier } from "./bindRigidCarrier";
import { playbackRigidCarrier } from "./playbackRigidCarrier";
import { rigidCarrierHolds } from "./rigidCarrierHolds";

const FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 1, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const SOCKET: IAutoMovieTransform = {
  translation: FRAME.position,
  rotation: FRAME.rotation,
  scale: { x: 1, y: 1, z: 1 },
};

function prop(): IAutoMovieMotionHumanProp {
  return {
    subject: "sled",
    frame: FRAME,
    points: {},
    motion: () => FRAME,
    point: () => () => ({
      point: FRAME.position,
      normal: { x: 0, y: 1, z: 0 },
    }),
  };
}

function source() {
  const unread = (): never => {
    throw new Error("metadata cannot sample its carrier");
  };
  const playback: IAutoMovieMotionPlayback<IRigidCarrierRead> =
    { sample: unread };
  const point: RigidCarrierPoint = () => unread;
  const interval = {
    start: 2,
    end: 3,
    contains: (t: number): boolean => t >= 2 && t < 3,
  };
  const model = { id: "sled" };
  const binding = bindRigidCarrier(model, unread, point, [interval], playback);
  return { binding, interval, model, playback };
}

describe("adaptRigidCarrier", () => {
  test("borrows the source playback and snapshots its authored half-open domain", () => {
    const { binding, interval, model, playback } = source();
    const adapted = adaptRigidCarrier(prop(), model, binding.motion, binding.point);
    interval.end = 99;
    const hold = rigidCarrierHolds(adapted)?.[0];
    assert.ok(hold);
    assert.notEqual(hold, interval);
    assert.equal(hold.start, 2);
    assert.equal(hold.end, 3);
    assert.equal(hold.contains(2), true);
    assert.equal(hold.contains(3), false);
    assert.equal(playbackRigidCarrier(adapted), playback);
  });

  test("requires the exact model and socket pair at admission and both adapters at read time", () => {
    const { binding, model, playback } = source();
    const candidate = prop();
    for (const [owner, point] of [
      [{ ...model }, binding.point],
      [model, () => () => SOCKET],
    ] as const) {
      const rejected = adaptRigidCarrier(candidate, owner, binding.motion, point);
      assert.equal(rejected, candidate);
      assert.equal(rigidCarrierHolds(rejected), undefined);
      assert.equal(playbackRigidCarrier(rejected), undefined);
    }
    const independent = adaptRigidCarrier(
      prop(),
      model,
      binding.motion,
      binding.point,
    );
    const moved = adaptRigidCarrier(prop(), model, binding.motion, binding.point);
    const rewired = adaptRigidCarrier(prop(), model, binding.motion, binding.point);
    moved.motion = () => FRAME;
    rewired.point = () => () => undefined;
    for (const changed of [moved, rewired]) {
      assert.equal(rigidCarrierHolds(changed), undefined);
      assert.equal(playbackRigidCarrier(changed), undefined);
    }
    assert.equal(playbackRigidCarrier(independent), playback);
    assert.equal(rigidCarrierHolds(independent)?.[0]?.start, 2);
  });
});
