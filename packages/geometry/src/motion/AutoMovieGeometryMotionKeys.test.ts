import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMotionKeys } from "./AutoMovieGeometryMotionKeys";

describe("AutoMovieGeometryMotionKeys", (): void => {
  const { select, solve, read } = AutoMovieGeometryMotionKeys;
  const line = (a: number, b: number, t: number) => a + (b - a) * t;
  const miss = (a: number, b: number, t: number, value: number) => Math.abs(value - line(a, b, t));

  test("unproved and outside poses use the law with serial and parallel keys", async () => {
    const guides = [0, 1, 2].map(() => Float64Array.of(0));
    const law = (pose: number) => 4 * pose * (2 - pose);
    const serial = select(guides, law, miss, 0.001);
    const parallel: typeof serial = [];
    await solve(guides, async (pose) => law(pose), miss, 0.001, 4, (key) => parallel.push(key));
    assert.deepEqual(parallel, serial);
    assert.deepEqual(serial.map(({ pose }) => pose), [0, 2]);
    const asked: number[] = [];
    const exact = (pose: number) => (asked.push(pose), law(pose));
    for (const pose of [2, 1, 0, -1, 3, 0.375]) {
      assert.equal(read(serial, pose, () => assert.fail(), exact), law(pose));
      assert.equal(await read(parallel, pose, () => assert.fail(), async (at) => exact(at)), law(pose));
    }
    assert.deepEqual(asked, [1, 1, -1, -1, 3, 3, 0.375, 0.375]);
  });

  test("only an intact incoming certificate admits a blend", () => {
    const guides = [0, 1].map((x) => Float64Array.of(x));
    const law = (x: number) => 4 * x * (1 - x);
    const bound = (a: number, b: number) => (b - a) ** 2 + 8 * Number.EPSILON;
    for (const tolerance of [0.26, 1 / 1024]) {
      const keys = select(guides, law, miss, tolerance, undefined, bound);
      let blends = 0, solves = 0;
      for (let i = 0; i <= 64; ++i) {
        const pose = i / 64;
        const value = read(keys, pose, (a, b, t) => (++blends, line(a, b, t)), (x) => (++solves, law(x)));
        assert.ok(Math.abs(value - law(pose)) <= tolerance);
      }
      assert.deepEqual([blends, solves], tolerance === 0.26 ? [62, 0] : [0, 48]);
    }
    for (const invalid of [-1, NaN, Infinity]) {
      const keys = select(guides, () => 0, miss, 0.01, undefined, () => invalid);
      assert.ok(keys.slice(1).every(({ certified }) => !certified));
    }
  });

  test("editing and restoring one incoming chord leaves its neighbours independent", () => {
    for (const height of [0, 4, 0]) {
      const law = (x: number): number => x > 1 && x < 2 ? 4 * height * (x - 1) * (2 - x) : 0;
      const keys = [0, 1, 2, 3].map((pose) => ({
        pose, value: law(pose), certified: pose !== 2 || height === 0,
      }));
      const solved: number[] = [];
      for (const x of [2.5, 1, 1.5, 2, 0.5])
        assert.equal(read(keys, x, line, (pose) => {
          solved.push(pose);
          return law(pose);
        }), law(x));
      assert.deepEqual(solved, height === 0 ? [] : [1.5]);
    }
  });

  test("an empty choice does no work until a pose is asked for", async () => {
    const never = (): never => assert.fail();
    const keys = select<number>([], never, miss, 0);
    await solve<number>([], never, miss, 0, 2, never);
    assert.deepEqual<typeof keys>(keys, []);
    const asked: number[] = [];
    const twice = (pose: number): number => {
      asked.push(pose);
      return 2 * pose;
    };
    const immediate: number = read(keys, 3, never, twice);
    assert.equal(immediate, 6);
    const deferred: number = await read(keys, -2, never, async (pose) => twice(pose));
    assert.equal(deferred, -4);
    assert.deepEqual(asked, [3, -2]);
  });

  test("describe returns a stable non-empty source description of the key chooser", (): void => {
    const first: string = AutoMovieGeometryMotionKeys.describe();
    const second: string = AutoMovieGeometryMotionKeys.describe();
    assert.equal(first, second);
    assert.ok(first.length > 0);
    assert.ok(first.includes("chooseMotionKeys"));
  });

  test("bounds the unit parabola keys at tolerance 0.02 to the independent five-key partition and rejects all seventeen", (): void => {
    const guides: Float64Array[] = Array.from(
      { length: 17 },
      (_: unknown, i: number): Float64Array => {
        const t: number = i / 16;
        return new Float64Array([t, t * t]);
      },
    );
    const law = (pose: number): number => (pose / 16) ** 2;
    const miss = (from: number, to: number, share: number, value: number): number =>
      Math.abs(value - (from + share * (to - from)));
    const tolerance: number = 0.02;
    const keys = AutoMovieGeometryMotionKeys.select(
      guides,
      (pose: number): number => law(pose),
      miss,
      tolerance,
      undefined,
      (from: number, to: number): number => (to - from) ** 2 / 1024 + 8 * Number.EPSILON,
    );
    // Chord error over k samples is (k/16)^2/4: four intervals fit (0.015625) and five exceed (0.024414).
    const errorOf = (k: number): number => (k / 16) ** 2 / 4;
    assert.ok(errorOf(4) <= tolerance && errorOf(5) > tolerance);
    assert.ok(keys.length <= 5, `expected at most 5 keys, got ${keys.length}`);
    assert.ok(keys.length < 17, "must not retain all 17 samples");
    assert.deepEqual([keys[0]!.pose, keys.at(-1)!.pose], [0, 16]);
    // Exact endpoint value ownership: the first and last keys carry the law values at 0 and 16.
    assert.equal(keys[0]!.value, law(0));
    assert.equal(keys.at(-1)!.value, law(16));
    for (let i = 1; i < keys.length; ++i) {
      const a = keys[i - 1]!;
      const b = keys[i]!;
      assert.ok(b.pose > a.pose);
      for (let sample = 0; sample <= 16; ++sample) {
        if (sample < a.pose || sample > b.pose) continue;
        const share = (sample - a.pose) / (b.pose - a.pose);
        const blended = a.value + share * (b.value - a.value);
        assert.ok(Math.abs(blended - law(sample)) <= tolerance + 1e-12, `span ${i} at ${sample}`);
      }
      // The worst point of a quadratic chord lies at the span midpoint.
      const middle = (a.pose + b.pose) / 2;
      const share = 0.5;
      const blended = a.value + share * (b.value - a.value);
      assert.ok(Math.abs(blended - law(middle)) <= tolerance + 1e-12, `midpoint of span ${i}`);
    }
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
