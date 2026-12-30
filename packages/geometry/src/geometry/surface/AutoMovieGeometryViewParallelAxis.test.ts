import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieConstructionParallelAxis,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewAxis } from "../loft/IAutoMovieViewAxis";
import type { IAutoMovieViewParallelAxis } from "../loft/IAutoMovieViewParallelAxis";
import type { IAutoMovieViewPart } from "../loft/IAutoMovieViewPart";
import { AutoMovieGeometryViewParallelAxis } from "./AutoMovieGeometryViewParallelAxis";

function makeOrigin(
  count: number,
  shift: number,
  scale: number,
): IAutoMovieViewParallelAxis.IOrigin {
  const buildCurve = (
    fn: (t: number) => number,
  ): IAutoMovieViewPart.IOutline => ({
    knots: Array.from({ length: count }, (_, i: number) => {
      const t: number = i / (count - 1);
      return {
        site: `k${i}`,
        station: t * 100 * scale,
        value: fn(t) * scale + shift,
      };
    }),
  });
  return {
    x: buildCurve((t: number): number => 10 * t + 2 * Math.sin(Math.PI * t)),
    y: buildCurve((t: number): number => 100 * t),
    z: buildCurve((t: number): number => -5 * t + Math.cos(Math.PI * t)),
  };
}

function countKnotReads(
  origin: IAutoMovieViewParallelAxis.IOrigin,
): { origin: IAutoMovieViewParallelAxis.IOrigin; reads: () => number } {
  let count: number = 0;
  const wrap = (
    curve: IAutoMovieViewPart.IOutline,
  ): IAutoMovieViewPart.IOutline => ({
    ...curve,
    knots: new Proxy(curve.knots, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++count;
        return Reflect.get(target, prop, receiver);
      },
    }),
  });
  return {
    origin: {
      x: wrap(origin.x),
      y: wrap(origin.y),
      z: wrap(origin.z),
    },
    reads: (): number => count,
  };
}

describe("AutoMovieGeometryViewParallelAxis", (): void => {
  test("create validates orthonormal directions including NaN and evaluates exact frames and jets", (): void => {
    const origin: IAutoMovieViewParallelAxis.IOrigin = makeOrigin(6, 0, 1);
    const created = AutoMovieGeometryViewParallelAxis.create(
      origin,
      [1, 0, 0],
      [0, 0, 1],
    );
    assert.equal(created.success, true);
    if (!created.success) return;

    const f = created.value.at(50);
    assert.ok(Math.abs(f.origin[1] - 50) <= 1e-10);
    assert.deepEqual(f.u, [1, 0, 0]);
    assert.deepEqual(f.v, [0, 0, 1]);

    const j = created.value.jet?.(50) ?? null;
    assert.notEqual(j, null);
    if (j !== null) {
      assert.deepEqual(j.value.origin, f.origin);
      assert.deepEqual(j.first.u, [0, 0, 0]);
      assert.deepEqual(j.second.v, [0, 0, 0]);
      assert.ok(Math.abs(j.first.origin[1] - 1) <= 1e-10);
    }

    // Refuses non-unit, non-orthogonal, and NaN/Infinity chart directions.
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create(origin, [2, 0, 0], [0, 0, 1]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create(origin, [1, 0, 0], [1, 0, 0]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create(origin, [Number.NaN, 0, 0], [0, 0, 1]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create(origin, [1, 0, 0], [0, Number.POSITIVE_INFINITY, 0]).success,
      false,
    );
  });

  test("jet returns null on chain-rule overflow and transfers cleanly into root parameter", (): void => {
    const steep = {
      knots: [
        { site: "a", station: 0, value: 0 },
        { site: "b", station: 1, value: 1e305 },
      ],
    };
    const flat = {
      knots: [
        { site: "a", station: 0, value: 0 },
        { site: "b", station: 1, value: 1 },
      ],
    };
    const axisRes = AutoMovieGeometryViewParallelAxis.create(
      { x: steep, y: flat, z: flat },
      [1, 0, 0],
      [0, 0, 1],
    );
    assert.equal(axisRes.success, true);
    if (!axisRes.success) return;
    const root: IAutoMovieConstructionOutlineParameter = {
      type: "root",
      end: "bottom",
      pole: 0,
    };
    assert.equal(axisRes.value.jet?.(1e10, root), null);
  });

  test("create reads source knots once, reuses prepared curves across probes, and preserves edit/undo parity", (): void => {
    for (const count of [16, 32]) {
      const baseOrigin: IAutoMovieViewParallelAxis.IOrigin = makeOrigin(count, 0, 1);
      const observed = countKnotReads(baseOrigin);
      const built = AutoMovieGeometryViewParallelAxis.create(
        observed.origin,
        [1, 0, 0],
        [0, 0, 1],
      );
      assert.equal(built.success, true);
      if (!built.success) continue;

      // Single pass per coordinate curve during create, zero reads during probes.
      assert.equal(observed.reads(), 3 * count);
      const probes: number[] = [0, 12.5, 37.5, 62.5, 87.5, 100];
      const firstFrames = probes.map((s: number) => built.value.at(s));
      const firstJets = probes.map((s: number) => built.value.jet?.(s) ?? null);
      assert.equal(observed.reads(), 3 * count);

      // Mutating caller input after create does not affect prepared axis.
      baseOrigin.x.knots[1]!.value += 500;
      const afterMutation = probes.map((s: number) => built.value.at(s));
      assert.deepEqual(afterMutation, firstFrames);
      baseOrigin.x.knots[1]!.value -= 500;

      // Edit and undo produce bit-exact parity with fresh axis.
      const edited = AutoMovieGeometryViewParallelAxis.create(
        makeOrigin(count, 10, 1),
        [1, 0, 0],
        [0, 0, 1],
      );
      const restored = AutoMovieGeometryViewParallelAxis.create(
        makeOrigin(count, 0, 1),
        [1, 0, 0],
        [0, 0, 1],
      );
      assert.equal(edited.success, true);
      assert.equal(restored.success, true);
      if (edited.success && restored.success) {
        assert.notDeepEqual(edited.value.at(50).origin, firstFrames[2]!.origin);
        assert.deepEqual(
          probes.map((s: number) => restored.value.at(s)),
          firstFrames,
        );
        assert.deepEqual(
          probes.map((s: number) => restored.value.jet?.(s) ?? null),
          firstJets,
        );
      }
    }
  });

  test("from converts metres to millimetres once and source returns isolated copies", (): void => {
    const declaration: IAutoMovieConstructionParallelAxis = {
      type: "parallel",
      origin: {
        x: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 1, value: 0.25 }] },
        y: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 1, value: 1 }] },
        z: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 1, value: -0.5 }] },
      },
      u: { x: 1, y: 0, z: 0 },
      v: { x: 0, y: 0, z: 1 },
    };
    const fromRes = AutoMovieGeometryViewParallelAxis.from(declaration);
    assert.equal(fromRes.success, true);
    if (!fromRes.success) return;

    const frame = fromRes.value.at(500);
    assert.ok(Math.abs(frame.origin[0] - 125) <= 1e-9);
    assert.ok(Math.abs(frame.origin[1] - 500) <= 1e-9);
    assert.ok(Math.abs(frame.origin[2] + 250) <= 1e-9);

    const copiedA = AutoMovieGeometryViewParallelAxis.source(fromRes.value);
    assert.notEqual(copiedA, null);
    assert.deepEqual(copiedA, declaration);
    copiedA!.origin.x.knots[1]!.value = 99;
    copiedA!.u.x = 0;

    const copiedB = AutoMovieGeometryViewParallelAxis.source(fromRes.value);
    assert.deepEqual(copiedB, declaration);

    const plainAxis: IAutoMovieViewAxis.IAxis = {
      at: () => ({ origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }),
    };
    assert.equal(AutoMovieGeometryViewParallelAxis.source(plainAxis), null);
  });
});
