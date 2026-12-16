import { qclose, vclose } from "@automovie/config";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareDecayedOffset } from "./prepareDecayedOffset";
import { samplePoseVelocityRotationVector } from "./samplePoseVelocityRotationVector";

describe("prepareDecayedOffset", () => {
  test("keeps the transverse cut rate and the same rotation on every frame grid", () => {
    // Replay the court-witness walk 150 ms before arrival against the stand
    // entry. Left thigh rotation vector (rad) and spin difference (rad/s).
    const x: IAutoMovieVector3 = {
      x: -0.521506287766272,
      y: 0.05524210336407578,
      z: -0.06645251132740917,
    };
    const v: IAutoMovieVector3 = {
      x: 0.3951218931671552,
      y: -1.159658630928685,
      z: 3.271128721508561,
    };
    const duration: number = 0.25;
    // Allow roundoff through the exponential and logarithm.
    const rounding: number = 1e-12;
    for (const through of [true, false]) {
      const read = prepareDecayedOffset(x, v, duration, through);
      const frames: (IAutoMovieQuaternion | null)[] = Array.from(
        { length: duration * 120 + 1 },
        (_, frame: number) => read(frame / 120),
      );
      assert.ok(vclose(samplePoseVelocityRotationVector(frames[0]!), x, rounding));
      assert.equal(frames.at(-1), null);
      if (through) {
        const half: IAutoMovieVector3 = samplePoseVelocityRotationVector(frames[15]!);
        // At half duration the quintic retains 3/16 of x and T/32 of v.
        // Recover all three rates, including motion across the initial axis.
        function rate(value: number, initial: number): number {
          return (32 * value - 6 * initial) / duration;
        }
        const recovered: IAutoMovieVector3 = {
          x: rate(half.x, x.x),
          y: rate(half.y, x.y),
          z: rate(half.z, x.z),
        };
        assert.ok(vclose(recovered, v, rounding));
      } else {
        // The homing bound ends Z at 101.57 ms and Y at 238.18 ms.
        assert.ok(frames[12]!.z < 0 && frames[13]!.z === 0);
        assert.ok(frames[28]!.y > 0 && frames[29]!.y === 0);
        assert.ok(frames[29]!.x < 0);
      }
      for (const fps of [24, 30]) {
        const replay = prepareDecayedOffset(x, v, duration, through);
        for (let frame: number = Math.floor(duration * fps); frame >= 0; --frame) {
          const expected: IAutoMovieQuaternion | null | undefined =
            frames[frame * (120 / fps)];
          const actual: IAutoMovieQuaternion | null = replay(frame / fps);
          if (expected === null) assert.equal(actual, null);
          else assert.ok(actual && expected && qclose(actual, expected, rounding));
        }
      }
    }
  });

  test("turns the decayed rotation vector back into a quaternion", () => {
    // A π/2 offset about +Y at rest decays as s^4 (5x/T^4 - 4x s/T^5); at the
    // cut it is the whole quarter turn.
    const offset = prepareDecayedOffset({ x: 0, y: Math.PI / 2, z: 0 }, { x: 0, y: 0, z: 0 }, 1, true);
    const start = offset(0)!;
    assert.ok(Math.abs(start.y - Math.SQRT1_2) <= 1e-12 && Math.abs(start.w - Math.SQRT1_2) <= 1e-12);
    // Halfway: s = 1/2, so (1/16)(5 - 2) = 3/16 of the angle.
    const half = offset(0.5)!;
    assert.ok(Math.abs(half.y - Math.sin((3 / 16) * (Math.PI / 4))) <= 1e-12);
  });

  test("reads no offset once the decay is done", () => {
    const offset = prepareDecayedOffset({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1, true);
    assert.equal(offset(1), null);
  });
});
