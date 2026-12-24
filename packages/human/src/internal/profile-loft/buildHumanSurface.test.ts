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
      at(way * long, radius * Math.cos(Math.PI * i / 8), radius * Math.sin(Math.PI * i / 8)))),
  };
}

const cross = (size: number): Readonly<Record<string, IHumanSkinSketch>> =>
  ({ trunk: rod(1, 4 * size, 24 * size), arm: rod(0, 2 * size, 16 * size) });
const joined = (radius: IHumanSkinNode.IBlend["radius"]): IHumanSkinNode =>
  ({ type: "union", radius, children: ["trunk", "arm"] });
/** How far the round between the arm and the trunk stands out of both rods, in metres. The arm is 2 mm thick to each side and the trunk 4 mm. */
const fold = ({ positions }: IHumanSurface): number => {
  let far: number = 0;
  for (let i: number = 0; i < positions.length; i += 3)
    if (Math.abs(positions[i]!) < 0.0005) far = Math.max(far, Math.min(Math.abs(positions[i + 1]!) - 0.002, Math.abs(positions[i + 2]!) - 0.004));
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
