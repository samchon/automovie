import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieServiceNetwork, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { serviceSegmentClashes } from "./serviceSegmentClashes";

type Point = readonly [number, number, number];

const place = ([x, y, z]: Point): IAutoMovieVector3 => ({ x, y, z });
const run = (id: string, from: string, to: string, radius: number, ...route: Point[]) => ({ id, from, to, radius, route: route.map(place) });
const node = (id: string, ...ports: string[]) => ({ id, ports: ports.map((port) => ({ id: port })) });

type Outline = readonly (readonly [number, number])[];
/** A run of any section, `y` of which points up. */
const duct = (id: string, from: string, to: string, outline: Outline, ...route: Point[]) =>
  ({ id, from, to, profile: { outline: outline.map(([x, y]) => ({ x, y })), up: { x: 0, y: 1, z: 0 } }, route: route.map(place) });
const box = (width: number, height: number): Outline =>
  [[-width / 2, -height / 2], [width / 2, -height / 2], [width / 2, height / 2], [-width / 2, height / 2]];

/** Pairs that clash, after a turn of the whole network about a skew axis. */
function clashes(nodes: object[], segments: (ReturnType<typeof run> | ReturnType<typeof duct>)[], turn: number = 0): string[] {
  const share: number = Math.sin(turn / 2) / Math.sqrt(14);
  const rotation = { x: share, y: 2 * share, z: 3 * share, w: Math.cos(turn / 2) };
  const turned = segments.map((segment) => ({
    ...segment,
    route: segment.route.map((point) => AutoMovieGeometryQuaternion.rotateVector(rotation, point)),
    ...("profile" in segment && {
      profile: { ...segment.profile, up: AutoMovieGeometryQuaternion.rotateVector(rotation, segment.profile.up) },
    }),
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

test("a duct clashes with its own width and height, and not with the circle round them", (): void => {
  // 0.6 wide and 0.2 high along x. The pipe across it has a radius of 0.05.
  const flat = duct("duct", "p1", "p2", box(0.6, 0.2), [-2, 0, 0], [2, 0, 0]);
  const above = (height: number) => run("pipe", "p3", "p4", 0.05, [0, height, -1], [0, height, 1]);
  const beside = (away: number) => run("pipe", "p3", "p4", 0.05, [0, -1, away], [0, 1, away]);
  for (const turn of TURNS) {
    assert.deepEqual(clashes([], [flat, above(0.15 - 1e-6)], turn), ["duct/pipe"]);
    assert.deepEqual(clashes([], [flat, above(0.15 + 1e-6)], turn), []);
    assert.deepEqual(clashes([], [flat, beside(0.35 - 1e-6)], turn), ["duct/pipe"]);
    assert.deepEqual(clashes([], [flat, beside(0.35 + 1e-6)], turn), []);
  }
});

test("a duct that is rolled about its own axis reaches as high as its raised edge", (): void => {
  for (const roll of [0.3, 0.9, 2]) {
    const straight = duct("duct", "p1", "p2", box(0.6, 0.2), [-2, 0, 0], [2, 0, 0]);
    const rolled = { ...straight, profile: { ...straight.profile, up: { x: 0, y: Math.cos(roll), z: Math.sin(roll) } } };
    const top: number = 0.3 * Math.abs(Math.sin(roll)) + 0.1 * Math.abs(Math.cos(roll));
    const above = (gap: number) => run("pipe", "p3", "p4", 0.05, [0, top + gap, -1], [0, top + gap, 1]);
    for (const turn of TURNS) {
      assert.deepEqual(clashes([], [rolled, above(0.05 - 1e-6)], turn), ["duct/pipe"]);
      assert.deepEqual(clashes([], [rolled, above(0.05 + 1e-6)], turn), []);
    }
  }
});

test("a mitred corner of a duct is full to its outer edge", (): void => {
  // The duct turns from x to z, so its outer edge stands at x = 2.3 and z = -0.3.
  const bend = duct("duct", "p1", "p2", box(0.6, 0.2), [0, 0, 0], [2, 0, 0], [2, 0, 2]);
  const post = (x: number, z: number) => run("post", "p3", "p4", 0.01, [x, -1, z], [x, 1, z]);
  for (const turn of TURNS) {
    assert.deepEqual(clashes([], [bend, post(2.28, -0.28)], turn), ["duct/post"]);
    assert.deepEqual(clashes([], [bend, post(2.32, -0.32)], turn), []);
    assert.deepEqual(clashes([], [bend, post(1.6, 0.4)], turn), []);
  }
});

test("a cable lies in a tray without a clash and strikes its side", (): void => {
  // Two centimetres of floor and sides round a hollow of 0.36 by 0.08, open at the top.
  const channel: Outline = [[-0.2, -0.05], [0.2, -0.05], [0.2, 0.05], [0.18, 0.05], [0.18, -0.03], [-0.18, -0.03], [-0.18, 0.05], [-0.2, 0.05]];
  const tray = duct("tray", "p1", "p2", channel, [0, 0, 0], [3, 0, 0]);
  const cable = (side: number) => run("cable", "p3", "p4", 0.01, [-1, 0, side], [4, 0, side]);
  for (const turn of TURNS) {
    assert.deepEqual(clashes([], [tray, cable(0.1)], turn), []);
    assert.deepEqual(clashes([], [tray, cable(0.175)], turn), ["tray/cable"]);
  }
});

test("ducts overlap freely in the fitting they share and clash behind it", (): void => {
  const tee = [node("tee", "t1", "t2")];
  const main = duct("main", "t1", "p1", box(0.4, 0.2), [0, 0, 0], [5, 0, 0]);
  const branch = (...way: Point[]) => duct("branch", "t2", "p2", box(0.2, 0.2), [0, 0, 0], ...way);
  for (const turn of TURNS) {
    assert.deepEqual(clashes(tee, [main, branch([0, 0, 3])], turn), []);
    assert.deepEqual(clashes(tee, [main, branch([0, 0, 1], [2, 0, 1], [2, 0, -1])], turn), ["main/branch"]);
  }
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
