import { nclose } from "@automovie/config";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";

type IMoment = IAutoMovieCompilerFilm.ISurfaceMoment;

describe("simplifySurfaceMotion", (): void => {
  const { simplifySurfaceMotion } = AutoMovieFilmOperations.transport();

  /** Two vertices over two seconds, of which the first rises by a law of time. */
  function moments(count: number, height: (t: number) => number): IMoment[] {
    return Array.from({ length: count }, (_: unknown, k: number): IMoment => {
      const time: number = (2 * k) / (count - 1);
      return { time, positions: [0, height(time), 0, 1, 0, 0], normals: null };
    });
  }

  test("keeps the ends of a straight motion and every sample of a zero tolerance", (): void => {
    const straight = simplifySurfaceMotion(moments(5, (t) => t), 0);
    assert.deepEqual(straight, { kept: [0, 4], evidence: [] });
    assert.deepEqual(simplifySurfaceMotion(moments(5, (t) => t * t), 0).kept, [0, 1, 2, 3, 4]);
  });

  test("keeps what there is of a motion without a gap", (): void => {
    const [only] = moments(2, (t) => t);
    for (const tolerance of [0, 0.1]) {
      assert.deepEqual(simplifySurfaceMotion([], tolerance), { kept: [], evidence: [] });
      assert.deepEqual(simplifySurfaceMotion([only!], tolerance), { kept: [0], evidence: [] });
    }
  });

  test("tells the bends of an exact motion from the first vertex that leaves the line", (): void => {
    let reads: number = 0;
    const all: IMoment[] = moments(240, (t) => t * t).map(({ time, positions }): IMoment => ({
      time,
      positions: new Proxy(new Float32Array(300).fill(positions[1]!), {
        get: (target, key): unknown => {
          if (typeof key === "string" && /^\d/u.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      }),
      normals: null,
    }));
    assert.equal(simplifySurfaceMotion(all, 0).kept.length, 240);
    // One vertex of three moments for each of the 238 samples between the ends.
    assert.equal(reads, 9 * 238);
  });

  test("holds each sample of a swing within the tolerance and reports the worst one", (): void => {
    const all: IMoment[] = moments(61, (t) => 0.1 * Math.sin(Math.PI * t));
    const { kept, evidence } = simplifySurfaceMotion(all, 0.001);
    assert.ok(kept.length > 2 && kept.length < all.length);
    let worst: number = 0;
    for (const [index, { time, positions }] of all.entries()) {
      const next: number = Math.max(1, kept.findIndex((entry) => entry >= index));
      const a: IMoment = all[kept[next - 1]!]!;
      const b: IMoment = all[kept[next]!]!;
      const u: number = (time - a.time) / (b.time - a.time);
      const drawn: number = (1 - u) * a.positions[1]! + u * b.positions[1]!;
      worst = Math.max(worst, Math.abs(drawn - positions[1]!));
    }
    assert.ok(worst <= 0.001);
    assert.equal(evidence.length, 1);
    assert.ok(evidence[0]!.maximum <= 0.001);
    assert.ok(nclose(evidence[0]!.maximum, worst, 1e-12));
  });

  test("splits by positions alone and names the moment and vertex of each greatest difference", (): void => {
    // The second vertex leaves the line by 0.05 m at the middle, and the normal of the first turns there.
    const bent: IMoment[] = [
      { time: 0, positions: [0, 0, 0, 5, 0, 0], normals: [0, 1, 0, 0, 1, 0] },
      { time: 0.5, positions: [1, 0, 0, 5, 0.05, 0], normals: [0, 0.8, 0.6, 0, 1, 0] },
      { time: 1, positions: [2, 0, 0, 5, 0, 0], normals: [0, 1, 0, 0, 1, 0] },
    ];
    const { kept, evidence } = simplifySurfaceMotion(bent, 0.1);
    assert.deepEqual(kept, [0, 2]);
    assert.deepEqual(
      evidence.map(({ metric, witness }) => [metric, witness]),
      [
        ["position-m", ["time", "0.5", "vertex", "1"]],
        ["normal-component", ["time", "0.5", "vertex", "0"]],
      ],
    );
    assert.ok(nclose(evidence[0]!.maximum, 0.05, 1e-12));
    assert.ok(nclose(evidence[1]!.maximum, 0.6, 1e-12));
    assert.deepEqual(simplifySurfaceMotion(bent, 0.01), { kept: [0, 1, 2], evidence: [] });
  });

  test("skips stationary vertices across RDP subdivision at positive tolerance with equal output", (): void => {
    const vertexCount: number = 101;
    const momentCount: number = 61;
    function build(moveSecond: boolean): {
      readonly frames: IMoment[];
      readonly reads: () => number;
    } {
      let reads: number = 0;
      const frames: IMoment[] = Array.from(
        { length: momentCount },
        (_: unknown, k: number): IMoment => {
          const time: number = (2 * k) / (momentCount - 1);
          const data: Float64Array = new Float64Array(vertexCount * 3);
          data[1] = 0.1 * Math.sin(Math.PI * time);
          for (let v: number = 1; v < vertexCount; ++v) data[v * 3] = v;
          if (moveSecond && k === 30) data[50 * 3 + 1] = 0.05;
          const proxy: Float64Array = new Proxy(data, {
            get: (target, key): unknown => {
              if (typeof key === "string" && /^\d/u.test(key)) ++reads;
              return Reflect.get(target, key, target);
            },
          });
          return { time, positions: proxy, normals: null };
        },
      );
      return { frames, reads: (): number => reads };
    }

    const reference = simplifySurfaceMotion(
      moments(momentCount, (t) => 0.1 * Math.sin(Math.PI * t)),
      0.001,
    );
    const single = build(false);
    const result = simplifySurfaceMotion(single.frames, 0.001);
    assert.deepEqual(result, reference);
    // 100 stationary vertices are scanned once (100 * 61 * 3 = 18300) and skipped
    // across every RDP gap; without pre-indexing, RDP reads > 120000 coordinates.
    assert.ok(single.reads() < 30_000, `reads=${single.reads()}`);

    // Positive control: moving a second vertex adds its reads and changes kept/evidence.
    const both = build(true);
    const moved = simplifySurfaceMotion(both.frames, 0.001);
    assert.ok(both.reads() > single.reads());
    assert.ok(moved.kept.includes(30));
  });
});
