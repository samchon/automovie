import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFilmView, IAutoMovieQuaternion, IAutoMovieResolvedCamera, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { aimRotation } from "./aimRotation";
import { aimTurn } from "./aimTurn";
import { aimedGroupWay } from "./aimedGroupWay";
import { fitGroup } from "./fitGroup";
import { fitPair } from "./fitPair";
import { fitSingle } from "./fitSingle";
import { groupWay } from "./groupWay";
import { pairWay } from "./pairWay";
import { preparePair } from "./preparePair";
import { prepareSingle } from "./prepareSingle";
import { singleWay } from "./singleWay";

const projection: IAutoMovieFilmView.IProjection = {
  left: -0.09, right: 0.11, top: 0.05, bottom: -0.06, near: 0.1, far: 1e5,
};
const v: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;

/** Numbers in [0, 1) by a counter. */
function drawer(seed: number): () => number {
  let state: number = seed;
  return (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** A vector whose length is at most `size`. */
function vector(draw: () => number, size: number): IAutoMovieVector3 {
  const [x, y, z]: readonly number[] = [draw(), draw(), draw()].map((one: number): number => (2 * one - 1) * size / Math.sqrt(3));
  return { x: x!, y: y!, z: z! };
}

/**
 * Compare a bound with the fits themselves: `count` sets of points that move
 * evenly, read at nine places of the span.
 */
function compare(
  count: number,
  fit: (points: readonly IAutoMovieVector3[], way: number) => { position: IAutoMovieVector3; bound: number } | null,
): void {
  const draw: () => number = drawer(7);
  let bounded: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const size: number = 0.1 * 100 ** draw();
    const way: number = 0.2 * size * draw();
    const middle: IAutoMovieVector3[] = Array.from({ length: 2 + i % 7 }, (): IAutoMovieVector3 => vector(draw, size));
    const moves: IAutoMovieVector3[] = middle.map((): IAutoMovieVector3 => vector(draw, way));
    const places: (ReturnType<typeof fit>)[] = Array.from({ length: 9 }, (_, step): ReturnType<typeof fit> =>
      fit(middle.map((point, j): IAutoMovieVector3 => v.addScaled(point, moves[j]!, (step - 4) / 8)), way));
    const centre: ReturnType<typeof fit> = places[4]!;
    if (!centre || centre.bound === Infinity) continue;
    ++bounded;
    for (const [a, from] of places.entries())
      for (const [b, to] of places.entries()) {
        if (!from || !to || a >= b) continue;
        const travelled: number = v.distance(from.position, to.position);
        assert.ok(travelled <= centre.bound * (b - a) / 8 * (1 + 1e-9) + 1e-9 * size,
          `case ${i}: ${travelled} is above ${centre.bound}`);
      }
  }
  assert.ok(bounded > count / 2, `Only ${bounded} of ${count} spans had a bound.`);
}

test("a camera framing one region never travels further than its bound", (): void => {
  const gate = prepareSingle(projection, { top: 0.1, bottom: 0.9, point: { x: 0.4, y: 1 / 3 }, bearing: { x: 0.3, y: 0.2, z: 1 } });
  assert.ok(gate);
  compare(1000, (points, way) => {
    const camera: IAutoMovieResolvedCamera | null = fitSingle({ points, projection }, gate);
    return camera && { position: camera.position, bound: singleWay(points, camera.position, gate, projection.near, way) };
  });
});

test("a camera framing a group at one rotation never travels further than its bound", (): void => {
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({ x: 0.1, y: 0.4, z: -0.2, w: 0.9 });
  compare(1000, (points, way) => {
    const camera: IAutoMovieResolvedCamera | null = fitGroup(rotation, projection, points);
    return camera && { position: camera.position, bound: groupWay(projection, way) };
  });
});

test("a camera framing two regions never travels further than its bound", (): void => {
  const gate = preparePair(projection, {
    points: [{ x: 0.3, y: 0.4 }, { x: 0.7, y: 0.6 }], theta: 1.2, phi: 0.3, up: { x: 0, y: 2, z: 0 },
  });
  assert.ok(gate);
  compare(1000, (points, way) => {
    // Two regions apart from each other, so that a line joins them.
    const [first, second]: readonly IAutoMovieVector3[][] = [points.slice(0, 1), points.slice(1)];
    const camera: IAutoMovieResolvedCamera | null = fitPair({ points: [first!, second!], projection, gate });
    function middle(region: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
      const [x, y, z]: readonly number[] = (["x", "y", "z"] as const).map((axis): number => {
        const values: readonly number[] = region.map((point): number => point[axis]);
        return (Math.min(...values) + Math.max(...values)) / 2;
      });
      return { x: x!, y: y!, z: z! };
    }
    return camera && { position: camera.position, bound: pairWay([middle(first!), middle(second!)], gate, [way, way]) };
  });
});

for (const type of ["up", "rest"] as const)
  test(`an aim fixed by its ${type} direction turns no further than its bound, and neither does the group it frames`, (): void => {
    const draw: () => number = drawer(11);
    const track: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
    let bounded: number = 0;
    for (let i: number = 0; i < 1000; ++i) {
      const size: number = 0.1 * 100 ** draw();
      const [originWay, way]: readonly number[] = [0.02 * size * draw(), 0.02 * size * draw()];
      const origin: IAutoMovieVector3 = vector(draw, size);
      const target: IAutoMovieVector3 = vector(draw, size);
      const points: readonly IAutoMovieVector3[] = [vector(draw, size), vector(draw, size), vector(draw, size)];
      const moves: readonly IAutoMovieVector3[] =
        [vector(draw, originWay!), ...[target, ...points].map((): IAutoMovieVector3 => vector(draw, way!))];
      function at(share: number): { camera: IAutoMovieResolvedCamera; points: readonly IAutoMovieVector3[] } | null {
        const from: IAutoMovieVector3 = v.addScaled(origin, moves[0]!, share);
        const rotation: IAutoMovieQuaternion | null = aimRotation({ position: from, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          v.addScaled(target, moves[1]!, share), track, type === "up" ? { x: 0, y: 1, z: 0 } : null);
        const moved: readonly IAutoMovieVector3[] = points.map((point, j): IAutoMovieVector3 => v.addScaled(point, moves[j + 2]!, share));
        const camera: IAutoMovieResolvedCamera | null = rotation && fitGroup(rotation, projection, moved);
        return camera && { camera, points: moved };
      }
      const [before, middle, after]: readonly ReturnType<typeof at>[] = [at(-0.5), at(0), at(0.5)];
      if (!before || !middle || !after) continue;
      const turn: number = aimTurn(origin, target, originWay! + way!, type === "up" ?
        { type, direction: { x: 0, y: 1, z: 0 } } : { type, direction: track });
      const bound: number = aimedGroupWay(middle.points, middle.camera.position, projection, way!, turn);
      if (bound === Infinity) continue;
      ++bounded;
      assert.ok(AutoMovieGeometryQuaternion.angle(before.camera.rotation, after.camera.rotation) <= turn + 1e-7, `case ${i}`);
      assert.ok(v.distance(before.camera.position, after.camera.position) <= bound * (1 + 1e-9) + 1e-9 * size, `case ${i}`);
    }
    assert.ok(bounded > 500);
  });

test("what does not move keeps the camera still", (): void => {
  const gate = prepareSingle(projection, { top: 0.1, bottom: 0.9, point: { x: 0.5, y: 0.5 }, bearing: { x: 0, y: 0, z: 1 } });
  assert.ok(gate);
  const points: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }];
  assert.equal(singleWay(points, { x: 0, y: 0, z: 5 }, gate, 0.1, 0), 0);
  assert.equal(groupWay(projection, 0), 0);
  assert.equal(pairWay([points[0]!, points[1]!], { angle: 1, theta: 1, phi: 0, up: { x: 1, y: 0, z: 0 } }, [0, 0]), 0);
});

test("a bound that does not exist is infinite and never a number", (): void => {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  // The target could pass the camera, or stand above it.
  assert.equal(aimTurn(zero, { x: 1, y: 0, z: 0 }, 1, { type: "up", direction: up }), Infinity);
  assert.equal(aimTurn(zero, { x: 0.01, y: 1, z: 0 }, 0.1, { type: "up", direction: up }), Infinity);
  assert.equal(aimTurn(zero, { x: 0.01, y: -1, z: 0 }, 0.1, { type: "rest", direction: up }), Infinity);
  assert.equal(pairWay([zero, { x: 0.01, y: 1, z: 0 }], { angle: 1, theta: 1, phi: 0, up }, [0.1, 0.1]), Infinity);
  assert.equal(pairWay([zero, { x: 0.1, y: 0, z: 0 }], { angle: 1, theta: 1, phi: 0, up }, [0.1, 0.1]), Infinity);
});
