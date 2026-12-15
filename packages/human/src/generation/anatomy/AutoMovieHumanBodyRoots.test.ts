import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanBodyRoots } from "./AutoMovieHumanBodyRoots";

/** A root loop of eight control points: stations then phases. */
const ROOT: number[] = [
  ...[400, 412, 420, 414, 401, 389, 382, 388],
  ...[0.0, 0.18, 0.4, 0.62, 0.7, 0.55, 0.3, 0.1],
];

/**
 * A root loop in a base chain's chart.
 *
 * Scenarios:
 *
 * 1. The loop closes after a turn of its parameter; a winding loop's phase
 *    gains a full turn per turn and its phase rate the winding, and the
 *    published derivatives are the loop's own.
 * 2. A chart point is inside a loop by the even-odd rule, with its phase on
 *    the branch nearest the loop's mean phase, so a loop across phase zero
 *    holds points given on either branch; a concave loop's notch is outside,
 *    and the station range is half open.
 */
describe("AutoMovieHumanBodyRoots", (): void => {
  test("closes its loop and winds it round the pole", (): void => {
    for (const u of [0.3, 2.1, 5.5]) {
      const open = AutoMovieHumanBodyRoots.point(ROOT, u);
      const turned = AutoMovieHumanBodyRoots.point(ROOT, u + 2 * Math.PI);
      assert.ok(open.every((v: number, k: number): boolean => nclose(v, turned[k]!, 1e-9)));
      const wound = AutoMovieHumanBodyRoots.point(ROOT, u, 1);
      const later = AutoMovieHumanBodyRoots.point(ROOT, u + 2 * Math.PI, 1);
      assert.ok(nclose(later[1] - wound[1], 2 * Math.PI, 1e-9));
      assert.ok(nclose(wound[3], open[3] + 1, 1e-12));
      const h: number = 1e-5;
      const [m, p] = [AutoMovieHumanBodyRoots.point(ROOT, u - h, 1), AutoMovieHumanBodyRoots.point(ROOT, u + h, 1)];
      assert.ok(nclose(wound[2], (p[0] - m[0]) / (2 * h), 1e-5));
      assert.ok(nclose(wound[3], (p[1] - m[1]) / (2 * h), 1e-5));
    }
    const polygon = AutoMovieHumanBodyRoots.polygon(ROOT, 12);
    assert.equal(polygon.length, 12);
    const quarter = AutoMovieHumanBodyRoots.point(ROOT, Math.PI / 2);
    assert.ok(nclose(polygon[3]![0], quarter[0], 1e-12) && nclose(polygon[3]![1], quarter[1], 1e-12));
  });

  test("tells inside from outside across the phase seam", (): void => {
    // A square about phase 0: stations [100, 120), phases [-0.3, 0.3].
    const square: [number, number][] = [[100, -0.3], [120, -0.3], [120, 0.3], [100, 0.3]];
    const inside = (s: number, t: number): boolean => AutoMovieHumanBodyRoots.inside(square, s, t);
    assert.ok(inside(110, 0.1));
    assert.ok(inside(110, 2 * Math.PI - 0.1));
    assert.ok(inside(110, 0.1 - 4 * Math.PI));
    assert.ok(!inside(110, 0.5));
    assert.ok(!inside(110, Math.PI));
    assert.ok(inside(100, 0) && !inside(120, 0) && !inside(99.9, 0));

    // An L whose notch is the upper right quarter.
    const ell: [number, number][] = [[0, 0], [20, 0], [20, 1], [10, 1], [10, 2], [0, 2]];
    assert.ok(AutoMovieHumanBodyRoots.inside(ell, 5, 1.5));
    assert.ok(AutoMovieHumanBodyRoots.inside(ell, 15, 0.5));
    assert.ok(!AutoMovieHumanBodyRoots.inside(ell, 15, 1.5));
  });

  test("prepareInside matches inside across phase seams, performs zero post-prepare loop reads, and isolates input mutation", (): void => {
    // Concave L-loop crossing the -pi/+pi phase seam (`[2.9, 3.3]` wraps past pi).
    const rawLoop: [number, number][] = [
      [100, 2.9],
      [120, 2.9],
      [120, 3.1],
      [110, 3.1],
      [110, 3.3],
      [100, 3.3],
    ];
    let loopReads: number = 0;
    const proxiedTuples: [number, number][] = rawLoop.map(
      (pt: [number, number]): [number, number] =>
        new Proxy(pt, {
          get(target: [number, number], prop: string | symbol): unknown {
            if (prop === "0" || prop === "1") ++loopReads;
            return Reflect.get(target, prop);
          },
        }),
    );
    const trackedLoop: readonly [number, number][] = new Proxy(proxiedTuples, {
      get(target: [number, number][], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++loopReads;
        return Reflect.get(target, prop);
      },
    });

    const prepared: (s: number, t: number) => boolean =
      AutoMovieHumanBodyRoots.prepareInside(trackedLoop);
    assert.ok(
      loopReads > 0,
      "prepareInside must snapshot input loop coordinates during preparation",
    );

    const probes: readonly [number, number][] = [
      [105, 3.0],
      [105, 3.0 - 2 * Math.PI],
      [105, 3.2 - 2 * Math.PI],
      [105, 3.2 + 4 * Math.PI],
      [115, 3.0],
      [115, 3.2], // concave notch -> outside
      [115, 3.2 - 2 * Math.PI], // concave notch on wrapped branch -> outside
      [100, 3.0], // lower station boundary (included)
      [120, 3.0], // upper station boundary (excluded, half-open)
      [99.5, 3.0], // below station range
      [105, 0.0], // far opposite phase
    ];

    loopReads = 0;
    // Query in forward, reverse and repeated orders with zero reads of the input loop.
    for (const [s, t] of [...probes, ...[...probes].reverse(), ...probes]) {
      const actual: boolean = prepared(s, t);
      const expected: boolean = AutoMovieHumanBodyRoots.inside(rawLoop, s, t);
      assert.strictEqual(
        actual,
        expected,
        `prepareInside(${s}, ${t})=${actual} must match inside=${expected}`,
      );
    }
    assert.strictEqual(
      loopReads,
      0,
      "prepared inside closure must perform zero post-prepare reads of the caller loop",
    );

    // Mutating the caller's loop in place must not affect the prepared snapshot;
    // preparing a fresh closure on the mutated loop must reflect the shift.
    assert.strictEqual(prepared(105, 3.0), true);
    for (const pt of rawLoop) pt[0] += 50;
    assert.strictEqual(
      prepared(105, 3.0),
      true,
      "mutating input loop in place must not alter prepared closure results",
    );
    assert.strictEqual(prepared(155, 3.0), false);
    const reprepared: (s: number, t: number) => boolean =
      AutoMovieHumanBodyRoots.prepareInside(rawLoop);
    assert.strictEqual(reprepared(105, 3.0), false);
    assert.strictEqual(reprepared(155, 3.0), true);
  });
});
