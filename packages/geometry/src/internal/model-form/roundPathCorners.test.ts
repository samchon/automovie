import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "./modelForms";
import { roundPathCorners } from "./roundPathCorners";

const origin = { x: 0, y: 0, z: 0 };

test("the bars of a rounded path use the tangent lengths and the chords of their common circle", () => {
  for (const bendRadius of [0.125, 0.25, 0.5]) {
    const radius: number = 0.01;
    const built = modelForms({
      physical: true,
      shape: {
        type: "path", radius, bendRadius,
        points: [{ ...origin, x: -1 }, origin, { ...origin, y: 2 }],
      },
    });
    assert.ok(built.success);
    const count: number = built.value.length - 2;
    const chord: number = 2 * bendRadius * Math.sin(Math.PI / (4 * count));
    for (const [i, form] of built.value.entries()) {
      const span: number = i === 0 ? 1 - bendRadius : i === count + 1 ? 2 - bendRadius : chord;
      assert.ok(nclose(form.volume, Math.PI * radius * radius * span, 1e-13));
      assert.ok(nclose(form.unit.y, radius * radius / 2, 1e-13));
      assert.ok(nclose(form.unit.x, radius * radius / 4 + span * span / 12, 1e-13));
      assert.ok(form.solid?.kind === "hull");
      const hull = form.solid.hull!;
      const edges = hull.faces.reduce((sum, face) => sum + face.loop.length, 0);
      assert.equal(hull.vertices.length - edges / 2 + hull.faces.length, 2);
    }
  }
});

test("the tangency points and every chord endpoint lie on the specified quarter circle", () => {
  for (const radius of [0.125, 0.5, 1]) {
    const first = { ...origin, x: -2 };
    const last = { ...origin, z: 1 };
    const points: IAutoMovieVector3[] = roundPathCorners([first, origin, last], radius, false);
    assert.deepEqual(points[0], first);
    assert.deepEqual(points[1], { ...origin, x: -radius });
    assert.deepEqual(points.at(-1), last);
    const stop: number = points.length - Number(radius < 1);
    assert.deepEqual(points[stop - 1], { ...origin, z: radius });
    for (let i: number = 1; i < stop; ++i) {
      const { x, y, z } = points[i]!;
      assert.equal(y, 0);
      assert.ok(nclose(Math.hypot(x + radius, z - radius), radius, ulps(radius, 4, "double")));
      assert.ok(x > points[i - 1]!.x);
    }
  }
});

test("two bends can share a tangent point but cannot consume the same stretch", () => {
  const square = [origin, { ...origin, x: 2 }, { x: 2, y: 2, z: 0 }, { ...origin, y: 2 }];
  const loop = roundPathCorners(square, 1, true);
  assert.deepEqual(loop[0], { x: 0, y: 1, z: 0 });
  for (const [i, point] of loop.entries()) {
    assert.notDeepEqual(point, loop.at(i - 1));
    assert.ok(nclose(Math.hypot(point.x - 1, point.y - 1), 1, ulps(1, 4, "double")));
  }
  assert.throws(() => roundPathCorners(square, 1 + Number.EPSILON, true), /segment 0/);
  assert.throws(() => roundPathCorners(square, -1, false), /positive/);
  assert.throws(() => roundPathCorners([origin, square[1]!, origin], 1, false), /reverse/);
});

test("a straight continuation retains its station in a spatial run", () => {
  const points = [origin, { ...origin, y: 1 }, { ...origin, y: 2 }, { x: 3, y: 2, z: 4 }];
  const run = roundPathCorners(points, 0.5, false);
  assert.deepEqual(run.slice(0, 2), points.slice(0, 2));
  assert.deepEqual(run[2], { ...origin, y: 1.5 });
  assert.deepEqual(run.at(-1), points.at(-1));
});
