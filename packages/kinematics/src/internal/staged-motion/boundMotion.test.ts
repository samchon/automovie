import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { carryMotion } from "../test/carryMotion";
import { boundMotion } from "./boundMotion";
import { heldSpans } from "./heldSpans";
import { unrollCurve } from "./unrollCurve";

test("dividing placements inside each pass reuses the repeated curve for the same pass window", () => {
  const motion = carryMotion();
  const parent = motion.bodies[0]!;
  const initial = parent.placements[0]!;
  for (const count of [8, 16]) {
    let reads = 0;
    const width = 3 / count;
    const curve: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, width),
      get coefficients() {
        ++reads;
        return Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      },
      repeats: { count, rise: Float64Array.of(width, 0, 0) },
    };
    const placements = Array.from({ length: count * 8 }, (_, i) => ({
      ...initial, interval: { start: i * width / 8, end: (i + 1) * width / 8 },
    }));
    const bound = (place: IAutoMovieStagedCurve) => boundMotion({
      interval: motion.interval, links: true, bodies: Int32Array.of(0),
      motion: {
        ...motion, bodies: [{ ...parent, placements }, ...motion.bodies.slice(1)],
        curves: motion.curves.map((one, i) => i === initial.place ? place : one),
      },
    });
    const expected = bound(unrollCurve(curve));
    reads = 0;
    assert.deepEqual(bound(curve), expected);
    assert.ok(reads <= 2 * count, String(reads));
  }
});

test("bounds on many children read a shared long repeat window once", () => {
  const base = carryMotion(42, Array(4).fill(BALL_AND_SLIDE_RIG));
  const parent = base.bodies[0]!;
  const child = base.bodies[1]!;
  const place = parent.placements[0]!.place;
  for (const count of [8, 16]) {
    let reads = 0;
    const curve: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 3 / count),
      get coefficients() {
        ++reads;
        return Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      },
      repeats: { count, rise: Float64Array.of(3 / count, 0, 0) },
    };
    const bound = (value: IAutoMovieStagedCurve) => boundMotion({
      interval: base.interval, links: true, bodies: Int32Array.from({ length: count }, (_, i) => i + 1),
      motion: {
        ...base, bodies: [parent, ...Array.from({ length: count }, (_, i) => ({ ...child, id: `part${i}` }))],
        curves: base.curves.map((one, i) => i === place ? value : one),
      },
    });
    const expected = bound(unrollCurve(curve));
    reads = 0;
    assert.deepEqual(bound(curve), expected);
    assert.equal(reads, 1);
  }
});

test("bounds read shared parent intervals without extending an isolated appearance into a span", (): void => {
  const original: IAutoMovieStagedMotion = carryMotion();
  const [parent, child] = original.bodies;
  const instant = { start: 1.5, end: 1.5 };
  const motion: IAutoMovieStagedMotion = {
    ...original,
    bodies: [parent!, {
      ...child!,
      exists: [instant],
      placements: [{ ...child!.placements[0]!, interval: instant }],
    }],
    orders: [{ interval: original.interval, bodies: Int32Array.of(0) }, { interval: instant, bodies: Int32Array.of(0, 1) }],
  };
  const point = heldSpans(motion, instant)(1);
  assert.deepEqual(point.map(({ sides, chain }) => [sides, chain.map(({ body }) => body)]), [
    [["right", "right"], [0, 1]],
  ]);
  const full = heldSpans(motion, motion.interval)(1);
  assert.deepEqual(full.map(({ interval, sides }) => [interval, sides]), []);
});

test("bounds read shared parent intervals in proportion to their number across transfers", (): void => {
  const motion: IAutoMovieStagedMotion = carryMotion(42, Array(4).fill(BALL_AND_SLIDE_RIG));
  // The first two bodies keep the same curves and links. Splitting both at the same seconds
  // cannot add any cut to a child's bound beyond those its own placements already require.
  const count = (pieces: number): number => {
    let reads: number = 0;
    const split = (body: number): IAutoMovieStagedBody => {
      const original: IAutoMovieStagedBody = motion.bodies[body]!;
      const placements: IAutoMovieStagedPlacement[] = Array.from({ length: pieces }, (_, i) => {
        const span = { start: 3 * i / pieces, end: 3 * (i + 1) / pieces };
        return {
          ...original.placements[0]!,
          get interval(): IAutoMovieMotionInterval {
            if (body === 0) ++reads;
            return span;
          },
        };
      });
      return { ...original, placements };
    };
    const child = split(1);
    const tail = [child, ...motion.bodies.slice(2)];
    const reference = { ...motion, bodies: [motion.bodies[0]!, ...tail] };
    const divided = { ...motion, bodies: [split(0), ...tail] };
    const compare = (start: number, end: number, bodies: Int32Array): void => {
      const query = { interval: { start, end }, bodies, links: true };
      const expected = boundMotion({ motion: reference, ...query });
      const actual = boundMotion({ motion: divided, ...query });
      assert.deepEqual(actual, expected);
      assert.deepEqual(actual.value.filter(({ link }) => link === -1).map(({ body }) => body), [...bodies]);
    };
    compare(0, 0.5, Int32Array.of(3));
    assert.equal(reads, 0, "the free parent has no further carrier");
    for (const second of [1, 2]) {
      compare(second, second, Int32Array.of(3));
      const cut = heldSpans(divided, { start: second, end: second })(3);
      const before = [2, 3];
      const during = [0, 1, 2, 3];
      assert.deepEqual(cut.map(({ sides, chain }) => [sides, chain.map(({ body }) => body)]), [
        [["left", "left"], second === 1 ? before : during],
        [["right", "right"], second === 1 ? during : before],
      ]);
    }
    reads = 0;
    compare(0, 3, Int32Array.of(3, 1, 3));
    // Independent children share the same carrier but ask in reverse chronological order.
    const siblings: IAutoMovieStagedBody[] = child.placements.map((placement, index) => ({
      ...child, id: `child-${index}`, exists: [placement.interval], placements: [placement],
    }));
    const query = {
      interval: motion.interval, links: false,
      bodies: Int32Array.from(siblings, (_, index) => siblings.length - index),
    };
    const family = (parent: IAutoMovieStagedBody): IAutoMovieStagedMotion => ({
      ...motion,
      bodies: [parent, ...siblings],
      orders: siblings.map(({ exists }, index) => ({ interval: exists[0]!, bodies: Int32Array.of(0, index + 1) })),
    });
    assert.deepEqual(
      boundMotion({ motion: family(divided.bodies[0]!), ...query }),
      boundMotion({ motion: family(reference.bodies[0]!), ...query }),
    );
    return reads;
  };
  const single: number = count(12);
  const twice: number = count(24);
  assert.ok(single > 0 && twice <= 2 * single, `parent interval reads ${single} then ${twice}`);
  // Each of two requests reads a placement for its interval and at most once each
  // for its curves and detached links, regardless of how many children ask.
  assert.ok(single <= 2 * 3 * 12 && twice <= 2 * 3 * 24, `parent interval reads ${single} then ${twice}`);
});
