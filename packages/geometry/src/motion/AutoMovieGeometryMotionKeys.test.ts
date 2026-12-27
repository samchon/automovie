import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMotionKeys } from "./AutoMovieGeometryMotionKeys";

describe("AutoMovieGeometryMotionKeys", (): void => {
  test("describe returns a stable non-empty source description of the key chooser", (): void => {
    const first: string = AutoMovieGeometryMotionKeys.describe();
    const second: string = AutoMovieGeometryMotionKeys.describe();
    assert.equal(first, second);
    assert.ok(first.length > 0);
    assert.ok(first.includes("chooseMotionKeys"));
  });

  test("select keeps endpoints on held or linear motions and refines curved motions across scales", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const held: Float64Array[] = Array.from(
        { length: 9 },
        (): Float64Array => new Float64Array([scale, -2 * scale]),
      );
      const heldKeys = AutoMovieGeometryMotionKeys.select(
        held,
        (pose: number): number => held[Math.floor(pose)]![0]!,
        (from: number, to: number, share: number, value: number): number =>
          Math.abs(value - (from + share * (to - from))),
        1e-9 * scale,
      );
      assert.deepEqual(
        heldKeys.map((k): number => k.pose),
        [0, 8],
      );

      const quadratic: Float64Array[] = Array.from(
        { length: 17 },
        (_: unknown, i: number): Float64Array => {
          const t: number = i / 16;
          return new Float64Array([t * scale, t * t * scale]);
        },
      );
      const curvedKeys = AutoMovieGeometryMotionKeys.select(
        quadratic,
        (pose: number): number => {
          const t: number = pose / 16;
          return t * t * scale;
        },
        (from: number, to: number, share: number, value: number): number =>
          Math.abs(value - (from + share * (to - from))),
        0.02 * scale,
      );
      assert.equal(curvedKeys[0]!.pose, 0);
      assert.equal(curvedKeys[curvedKeys.length - 1]!.pose, 16);
      assert.ok(curvedKeys.length > 2);
      for (let i: number = 1; i < curvedKeys.length; ++i)
        assert.ok(curvedKeys[i]!.pose > curvedKeys[i - 1]!.pose);
      for (let i = 0; i <= 16; ++i) {
        const end = curvedKeys.findIndex((key) => key.pose >= i);
        const b = curvedKeys[end]!;
        const a = curvedKeys[Math.max(0, end - 1)]!;
        const share = end === 0 ? 0 : (i - a.pose) / (b.pose - a.pose);
        const restored = a.value + share * (b.value - a.value);
        assert.ok(Math.abs(restored - scale * i * i / 256) <= 0.02 * scale);
      }
    }
  });
});
