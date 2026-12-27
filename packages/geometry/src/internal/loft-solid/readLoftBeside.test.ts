import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftBeside } from "./ILoftBeside";
import type { ILoftComposition } from "./ILoftComposition";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftBeside } from "./readLoftBeside";

/** Searches of a skin, and the triangles that they measure. */
const WORK: { searches: number; triangles: number } = vi.hoisted(() => ({ searches: 0, triangles: 0 }));
vi.mock(import("./nearestLoftTriangle"), async (load) => {
  const { nearestLoftTriangle } = await load();
  return {
    nearestLoftTriangle: (...args: Parameters<typeof nearestLoftTriangle>): number => {
      ++WORK.searches;
      return nearestLoftTriangle(...args);
    },
  };
});
vi.mock(import("./projectLoftTriangle"), async (load) => {
  const { projectLoftTriangle } = await load();
  return {
    projectLoftTriangle: (...args: Parameters<typeof projectLoftTriangle>): number => {
      ++WORK.triangles;
      return projectLoftTriangle(...args);
    },
  };
});

const { cos, sin } = AutoMovieGeometryMath;
const RADIUS: number = 10;
const CELL: number = 0.8;

/** A ball about a place on the x axis. */
const ball = (x: number): ILoftComposition.IPart => ({
  type: "part", name: `${x}`, frame: null, root: 0,
  solid: prepareLoftSolid({
    detail: CELL, start: [x, -RADIUS, 0], end: [x, RADIUS, 0],
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = RADIUS * sin(Math.PI * i / 8);
      return [x + wide * cos(Math.PI * j / 8), -RADIUS * cos(Math.PI * i / 8), wide * sin(Math.PI * j / 8)];
    })),
  }),
});

const OPEN: ILoftBeside = { far: 2, cell: CELL, width: 0, fold: 0 };

test("a ball reads the skin of another one near their crossing, and searches no whole ball for it", () => {
  const [part, other]: ILoftComposition.IPart[] = [ball(0), ball(13)];
  Object.assign(WORK, { searches: 0, triangles: 0 });
  const { others, depth } = readLoftBeside({
    part: part!, joins: [{ part: other!, cell: CELL, width: 2, cuts: [] }], cutters: [], open: OPEN,
  });
  const { positions } = part!.solid;
  let near: number = 0;
  for (const [v, { far }] of others.entries()) {
    const [x, y, z] = positions.slice(3 * v, 3 * v + 3) as unknown as AutoMovieVector3Tuple;
    const expected: number = Math.sqrt((x - 13) * (x - 13) + y * y + z * z) - RADIUS;
    // A cubic through sixteen points leaves a circle by less than a thousandth of its radius.
    if (Math.abs(expected) < 1.95) {
      ++near;
      assert.ok(Math.abs(far - expected) < 0.03, `${far} instead of ${expected}`);
    } else if (expected > 2.05) assert.equal(far, OPEN.far);
    // The search reaches further than the join by the rise of the skin over its triangles, and a reading adds that rise.
    else if (expected < -2.05 - 2 * other!.solid.rise) assert.equal(far, -Infinity);
    else assert.ok(far === -Infinity || Math.abs(far - expected) < 0.03, `${far} instead of ${expected}`);
  }
  assert.ok(near > 50);
  // The answer of the vertex before bounds the next one by a cell more than its distance d <= 2. A ball of radius
  // 2 + 0.8 cuts a disc of radius sqrt(2.8 ** 2 - 2 ** 2) < 2 out of the skin, 12 square units or 38 triangles of
  // 0.8 * 0.8 / 2, and the leaves that reach into it hold about as many again.
  assert.ok(WORK.searches > near);
  assert.ok(WORK.triangles <= 76 * WORK.searches, `${WORK.triangles} triangles in ${WORK.searches} searches`);
  assert.ok(other!.solid.triangles.length / 3 > 760);
  // The depth of a vertex is measured only when somebody asks for more than is known of it.
  const deep: number = others.findIndex(({ far }) => far === -Infinity);
  assert.equal(depth(deep, 1), Infinity);
  const [x, y, z] = positions.slice(3 * deep, 3 * deep + 3) as unknown as AutoMovieVector3Tuple;
  assert.ok(Math.abs(depth(deep, 100) - (RADIUS - Math.sqrt((x - 13) * (x - 13) + y * y + z * z))) < 0.03);
});

test("of two balls that hold a vertex the deeper one is read, whichever comes first", () => {
  // At the end of the ball on the x axis one skin stands 0.5 ahead and the other one 1.5.
  const [part, shallow, deeper]: ILoftComposition.IPart[] = [ball(0), ball(19.5), ball(18.5)];
  const joins = [shallow!, deeper!].map((one) => ({ part: one, cell: CELL, width: 0, cuts: [] }));
  const { positions } = part!.solid;
  let last: number = 0;
  for (let v: number = 0; v < positions.length / 3; ++v) if (positions[3 * v]! > positions[3 * last]!) last = v;
  for (const order of [joins, [...joins].reverse()]) {
    const { others, depth } = readLoftBeside({ part: part!, joins: order, cutters: [], open: OPEN });
    assert.ok(others[last]!.far < -0.8);
    assert.ok(Math.abs(depth(last, 100) - 1.5) < 0.03, `${depth(last, 100)}`);
  }
});
