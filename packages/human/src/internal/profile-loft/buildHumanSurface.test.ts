import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
import { buildHumanSurface } from "./buildHumanSurface";

/** A round rod along an axis through the origin. */
function rod(axis: 0 | 1, radius: number, long: number): IHumanSkinSketch {
  const at = (way: number, side: number, depth: number): AutoMovieVector3Tuple =>
    (axis ? [side, way, depth] : [way, -side, depth]);
  return {
    detail: radius / 4, half: radius, start: at(-long - radius / 2, 0, 0), end: at(long + radius / 2, 0, 0),
    rows: [-1, -0.5, 0, 0.5, 1].map((way) => Array.from({ length: 16 }, (_, i) =>
      at(way * long, radius * AutoMovieGeometryMath.cos(Math.PI * i / 8), radius * AutoMovieGeometryMath.sin(Math.PI * i / 8)))),
  };
}

const cross = (size: number): Readonly<Record<string, IHumanSkinSketch>> =>
  ({ trunk: rod(1, 4 * size, 24 * size), arm: rod(0, 2 * size, 16 * size) });
const joined = (radius: IHumanSkinNode.IBlend["radius"]): IHumanSkinNode =>
  ({ type: "union", radius, children: ["trunk", "arm"] });
/** How far the round between the arm and the trunk stands out of both rods at their crossing, in metres. The arm is 2 mm thick to each side and the trunk 4 mm. */
const fold = ({ positions }: IHumanSurface): number => {
  let far: number = 0;
  for (let i: number = 0; i < positions.length; i += 3) {
    const [x, y, z]: readonly [number, number, number] = [Math.abs(positions[i]!), Math.abs(positions[i + 1]!), Math.abs(positions[i + 2]!)];
    if (x < 0.0005 && y < 0.008 && z < 0.008) far = Math.max(far, Math.min(y - 0.002, z - 0.004));
  }
  return far;
};

test("a join measured by a part grows with the body", (): void => {
  const radius: IHumanSkinNode.IRadius = { share: 1.5, of: ["trunk", "arm"] };
  const [one, two] = [1, 2].map((size) => buildHumanSurface(joined(radius), cross(size)));
  assert.equal(two!.positions.length, one!.positions.length);
  assert.ok(two!.positions.every((v, i) => nclose(v, 2 * one!.positions[i]!, 1e-9)));
  // The smaller part measures it: 1.5 times the arm's 2 mm.
  assert.deepEqual(buildHumanSurface(joined(3), cross(1)).positions, one!.positions);
  assert.ok(fold(one!) > fold(buildHumanSurface(joined(0), cross(1))));
});

test("a join is never narrower than a cell of the part that measures it", (): void => {
  const [thin, cell] = [{ share: 0.01, of: ["arm"] }, 0.5].map((radius) => buildHumanSurface(joined(radius), cross(1)));
  assert.deepEqual(thin!.positions, cell!.positions);
});

test("a right part of its own shapes the right side alone", (): void => {
  const pair: IHumanSkinNode = { type: "union", radius: 0.5, children: ["trunk", { type: "pair", radius: 0, child: "arm" }] };
  const { trunk } = cross(1);
  // An arm from inside the trunk to the left.
  const arm = (long: number): IHumanSkinSketch => {
    const { rows, start, end, ...rest } = rod(0, 2, long / 2);
    const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x + long / 2 + 1, y, z];
    return { ...rest, rows: rows.map((row) => row.map(move)), start: move(start!), end: move(end!) };
  };
  /** Reach of the skin to the left and to the right, in millimetres. */
  const reach = ({ positions }: IHumanSurface): [left: number, right: number] => {
    const across: number[] = [...positions.filter((_, i) => i % 3 === 2)];
    return [-1000 * Math.min(...across), 1000 * Math.max(...across)];
  };
  const sides: Readonly<Record<string, IHumanSkinSketch>> = { trunk: trunk!, arm: arm(16) };
  const [same, longer]: IHumanSurface[] = [sides, { ...sides, "arm.right": arm(20) }].map((sketches) => buildHumanSurface(pair, sketches));
  assert.equal(reach(same!)[0], reach(same!)[1]);
  // Within one cell of the mesh.
  assert.ok(Math.abs(reach(longer!)[0] - reach(same!)[0]) < 0.5);
  assert.ok(Math.abs(reach(longer!)[1] - reach(same!)[1] - 4) < 0.5);
  assert.deepEqual([longer!.parts.includes("arm.right"), longer!.notes], [true, []]);
});

test("a part that the assembly does not name is named", (): void => {
  const notes = (sketches: ReturnType<typeof cross>): string[] => buildHumanSurface(joined(1), sketches).notes.map(({ node }) => node);
  assert.deepEqual(notes(cross(1)), []);
  assert.deepEqual(notes({ ...cross(1), tail: rod(0, 1, 9) }), ["tail"]);
});

test("a part that is missing or has no breadth is refused by name", (): void => {
  const { trunk, arm } = cross(1);
  assert.throws(() => buildHumanSurface(joined(1), { trunk: trunk! }), /Missing part: arm/u);
  const { half: _, ...bare } = arm!;
  assert.throws(() => buildHumanSurface(joined({ share: 1, of: ["arm"] }), { trunk: trunk!, arm: bare }), /without a breadth: arm/u);
});
