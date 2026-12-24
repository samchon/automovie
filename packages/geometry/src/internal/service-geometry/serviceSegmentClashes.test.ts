import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieServiceNetwork, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { serviceSegmentClashes } from "./serviceSegmentClashes";

type Point = readonly [number, number, number];

const place = ([x, y, z]: Point): IAutoMovieVector3 => ({ x, y, z });
const run = (id: string, from: string, to: string, radius: number, ...route: Point[]) => ({ id, from, to, radius, route: route.map(place) });
const node = (id: string, ...ports: string[]) => ({ id, ports: ports.map((port) => ({ id: port })) });

/** Pairs that clash, after a turn of the whole network about a skew axis. */
function clashes(nodes: object[], segments: ReturnType<typeof run>[], turn: number = 0): string[] {
  const share: number = Math.sin(turn / 2) / Math.sqrt(14);
  const rotation = { x: share, y: 2 * share, z: 3 * share, w: Math.cos(turn / 2) };
  const turned = segments.map((segment) => ({
    ...segment,
    route: segment.route.map((point) => AutoMovieGeometryQuaternion.rotateVector(rotation, point)),
  }));
  return serviceSegmentClashes({ nodes, segments: turned } as unknown as IAutoMovieServiceNetwork)
    .map(({ left, right }): string => `${left}/${right}`);
}
const TURNS: readonly number[] = [0, 0.4, 1.3, 2.9];

test("two runs clash just below the sum of their radii and not just above, at any turn", (): void => {
  const pair = (gap: number) => [
    run("a", "p1", "p2", 0.1, [-2, 0, 0], [2, 0, 0]),
    run("b", "p3", "p4", 0.05, [-1, -1, gap], [1, 1, gap]),
  ];
  for (const turn of TURNS) {
    assert.deepEqual(clashes([], pair(0.15 - 1e-6), turn), ["a/b"]);
    assert.deepEqual(clashes([], pair(0.15 + 1e-6), turn), []);
  }
  assert.deepEqual(clashes([], pair(0.15)), [], "runs that touch");
});

test("a diagonal run leaves the corners of its box free", (): void => {
  const segments = [
    run("riser", "p1", "p2", 0.1, [0, 0, 0], [4, 4, 0]),
    run("below", "p3", "p4", 0.1, [3, 0.5, -1], [3, 0.5, 1]),
    run("through", "p5", "p6", 0.1, [3, 3, -1], [3, 3, 1]),
  ];
  assert.deepEqual(clashes([], segments), ["riser/through"]);
});

test("each clash comes once in segment order, and a run of one point is left out", (): void => {
  assert.deepEqual(
    clashes([], [
      run("a", "p1", "p2", 0.1, [0, 0, 0], [4, 0, 0]),
      run("b", "p3", "p4", 0.1, [0, 0.1, 0], [2, 0.1, 0], [4, 0.1, 0]),
      run("c", "p5", "p6", 0.1, [0, 5, 0], [4, 5, 0]),
      run("point", "p7", "p8", 0.1, [1, 0, 0]),
    ]),
    ["a/b"],
  );
});

test("runs overlap freely in the fitting they share, at any angle", (): void => {
  const tee = [node("tee", "t1", "t2", "t3")];
  for (const degrees of [180, 90, 45, 10]) {
    const angle: number = (degrees * Math.PI) / 180;
    const branch: Point = [3 * Math.cos(angle), 3 * Math.sin(angle), 0];
    for (const turn of TURNS)
      assert.deepEqual(
        clashes(tee, [
          run("main", "p1", "t1", 0.1, [3, 0, 0], [0, 0, 0]),
          run("branch", "t2", "p2", 0.05, [0, 0, 0], branch),
        ], turn),
        [],
        `${degrees} degrees`,
      );
  }
});

test("runs from one fitting clash where they cross behind it", (): void => {
  const tee = [node("tee", "t1", "t2")];
  const main = run("main", "t1", "p1", 0.1, [0, 0, 0], [5, 0, 0]);
  const over = (height: number) => run("branch", "t2", "p2", 0.05, [0, 0, 0], [0, 1, 0], [2, 1, 0], [2, 1, height], [2, -1, height]);
  for (const turn of TURNS) {
    assert.deepEqual(clashes(tee, [main, over(0.1)], turn), ["main/branch"]);
    assert.deepEqual(clashes(tee, [main, over(0.2)], turn), []);
  }
});

test("a run that never leaves the other is a clash in spite of the common node", (): void => {
  const ends = [node("first", "a1", "b1"), node("last", "a2", "b2")];
  const main = run("main", "a1", "p1", 0.1, [0, 0, 0], [5, 0, 0]);
  assert.deepEqual(clashes(ends, [main, run("inside", "b1", "p2", 0.05, [0, 0, 0], [3, 0, 0])]), ["main/inside"]);
  assert.deepEqual(clashes(ends, [main, run("late", "b1", "p2", 0.05, [0, 0, 0], [3, 0, 0], [3, 2, 0])]), ["main/late"]);
  const whole = (id: string, from: string, to: string, ...way: Point[]) => run(id, from, to, 0.1, [0, 0, 0], ...way, [5, 0, 0]);
  assert.deepEqual(clashes(ends, [whole("one", "a1", "a2"), whole("two", "b1", "b2")]), ["one/two"]);
  assert.deepEqual(clashes(ends, [whole("one", "a1", "a2"), whole("bypass", "b1", "b2", [0, 1, 0], [5, 1, 0])]), []);
});
