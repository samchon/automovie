import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
import { buildHumanSurface } from "./buildHumanSurface";
import { composeHumanSkin } from "./composeHumanSkin";
import { meshHumanSurface } from "./meshHumanSurface";
import { compareHumanStages } from "../test/stage-witness/compareHumanStages";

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

test.each([16, 32])("an isolated narrow loft keeps its sections and winding across %i samples", (count): void => {
  const radius = 2;
  const arm = rod(1, radius, 8);
  const sketch = { ...arm, detail: 0.1, rows: arm.rows.map(([first]) =>
    Array.from({ length: count }, (_, i): AutoMovieVector3Tuple => [
      radius * AutoMovieGeometryMath.cos(2 * Math.PI * i / count), first![1],
      radius * AutoMovieGeometryMath.sin(2 * Math.PI * i / count),
    ])) };
  const first = buildHumanSurface("arm", { arm: sketch });
  const again = buildHumanSurface("arm", { arm: sketch, unused: rod(0, 1, 4) });
  // The pole-to-pole distance is 18 mm. The rows span only 16 mm.
  assert.equal(first.loftFaces!.within, 0.09);
  assert.deepEqual(again.loftFaces, first.loftFaces);
  assert.deepEqual(again.indices, first.indices);
  assert.deepEqual(again.positions, first.positions);
  assert.deepEqual(again.normals, first.normals);
  assert.equal(again.notes.length, first.notes.length + 1);
  let checked = 0;
  for (let i = 0; i < first.positions.length; i += 3) {
    if (Math.abs(first.positions[i + 1]!) > 0.004) continue;
    const x = first.positions[i]!, z = first.positions[i + 2]!;
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z) - 0.002) <= 0.0001);
    assert.ok(x * first.normals[i]! + z * first.normals[i + 2]! > 0);
    ++checked;
  }
  assert.ok(checked >= count);
});

test("a local cutter and a tighter millimetre limit each constrain the assembled faces", () => {
  const cut: IHumanSkinNode = { type: "difference", radius: 0, children: ["stock", "tool"] };
  const sketches = { stock: rod(1, 3, 6), tool: rod(0, 1, 5) };
  // The 11 mm transverse tool crosses a stock 15 mm long.
  const loose = buildHumanSurface(cut, sketches, "deferNormals", 0.001);
  assert.equal(loose.loftFaces!.within, 0.055);
  const notes: typeof loose.notes[number][] = [];
  const tight = buildHumanSurface(cut, sketches, undefined, 0.000025, undefined, undefined, notes);
  assert.equal(tight.loftFaces!.within, 0.025);
  assert.deepEqual(tight.indices, loose.indices);
  assert.deepEqual(tight.positions, loose.positions);
  assert.deepEqual(notes, tight.notes);
});

test("a point alone supplies no length for a loft face proof", () => {
  const point: AutoMovieVector3Tuple = [500, 700, -300];
  const sketch: IHumanSkinSketch = {
    start: point, end: point, rows: [[point, point, point], [point, point, point]], detail: 1,
  };
  assert.throws(() => meshHumanSurface("point", { point: sketch }), /positive local extent.*point/u);
});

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
  assert.deepEqual(thin!.indices, cell!.indices);
  assert.deepEqual(thin!.normals, cell!.normals);
});

test("local refinement changes only the declared join's cell floor", (): void => {
  const read = (radius: IHumanSkinNode.IRadius) => {
    const { tree, notes } = composeHumanSkin(joined(radius), cross(1));
    assert.equal(tree.type, "union");
    return [tree.radius, tree.detail, notes.map(({ node }) => node)];
  };
  const round = { share: 0.125, of: ["arm"] };
  assert.deepEqual(read(round), [0.5, undefined, ["arm"]]);
  assert.deepEqual(read({ ...round, refine: true }), [0.25, 0.25, []]);
  assert.deepEqual(read({ ...round, share: 0.01, refine: true }), [0.125, 0.125, ["arm"]]);
  assert.deepEqual(read({ ...round, share: 0 }), [0, undefined, []]);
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

test("separate arms both appear for inspection and only the larger sheet survives assembly", (): void => {
  const detached = (radius: number): IHumanSkinSketch => {
    const { rows, start, end, ...rest } = rod(1, radius, 6);
    const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x + 12, y, z];
    return { ...rest, rows: rows.map((row) => row.map(move)), start: move(start!), end: move(end!) };
  };
  const pair: IHumanSkinNode = { type: "pair", radius: 0, child: "arm" };
  const sketches = { arm: detached(3), "arm.right": detached(1.5), unused: rod(1, 2, 6) };
  const raw: IHumanSurface = meshHumanSurface(pair, sketches);
  let left: number = 0;
  let right: number = 0;
  for (let i: number = 0; i < raw.indices.length; i += 3) {
    const side: number = Math.sign(raw.positions[3 * raw.indices[i]! + 2]!);
    for (let j: number = i; j < i + 3; ++j) {
      const vertex: number = raw.indices[j]!;
      assert.ok(side * raw.positions[3 * vertex + 2]! > 0);
      assert.equal(raw.parts[raw.owners[vertex]!], side < 0 ? "arm" : "arm.right");
    }
    if (side < 0) ++left;
    else ++right;
  }
  assert.ok(left > 0 && right > 0);
  assert.ok(raw.notes.some(({ node }) => node === "unused"));
  // The right drawing spans 13.5 mm between poles. Neither the separation
  // of the arms nor the unused 10 mm rod changes its position allowance.
  assert.equal(raw.loftFaces!.within, 0.0675);
  const skin: IHumanSurface = buildHumanSurface(pair, sketches);
  const { normals, ...outer } = skin;
  assert.equal(normals.length, skin.positions.length);
  assert.deepEqual(buildHumanSurface(pair, sketches, "deferNormals"), outer);
  assert.deepEqual(skin.loftFaces, raw.loftFaces);
  assert.equal(skin.indices.length, 3 * left);
  assert.ok(skin.positions.every((v, i) => i % 3 !== 2 || v < 0));
  assert.deepEqual(skin.notes.slice(0, raw.notes.length), raw.notes);
  assert.equal(skin.notes.length, raw.notes.length + 1);
  const loose = skin.notes[raw.notes.length]!;
  assert.equal(loose.node, "arm.right");
  assert.equal(loose.contract, "one piece of skin");
  assert.ok(loose.detail.startsWith(`A loose piece of ${right} triangles`));
  // Independent #9073 stage witness locates the discarded right arm at outerSkin without trusting notes.
  const stages = compareHumanStages(
    { sampledRing: sketches, rawAssembly: raw, outerSkin: skin },
    {
      checkSelfIntersections: false,
      parts: [
        { feature: "arm", side: "left", probe: [0, 0, -0.012], radius: 0.006, minTriangles: 4 },
        { feature: "arm", side: "right", probe: [0, 0, 0.012], radius: 0.006, minTriangles: 4 },
      ],
    },
    { mirrored: new Set(["arm"]) },
  );
  assert.equal(stages.earliestFailure?.stage, "outerSkin");
  assert.equal(stages.earliestFailure?.kind, "missingPart");
  assert.equal(stages.earliestFailure?.side, "right");
  assert.equal(stages.earliestFailure?.feature, "arm");
});

test("a cavity too narrow for the mesh is named although it gets no faces", (): void => {
  const drill = (radius: number): IHumanSurface => buildHumanSurface(
    { type: "difference", radius: 0, children: ["trunk", "drill"] },
    { trunk: { ...rod(1, 8, 24), detail: 2 }, drill: { ...rod(1, radius, 12), detail: 2 } },
  );
  // The wall round the wide one is two cells thick. The mesh drops a wall thinner than the diagonal of one.
  const [narrow, wide]: IHumanSurface[] = [drill(1.1), drill(4)];
  assert.deepEqual(narrow!.notes.map(({ node, contract }) => [node, contract]), [["skin", "one piece of skin"]]);
  const [count, x, y, z]: number[] = narrow!.notes[0]!.detail.match(/-?\d+(?:\.\d+)?/gu)!.map(Number);
  assert.equal(count, 1);
  // The place is on the wall of the drill, in millimetres.
  assert.ok(Math.abs(Math.sqrt(x! * x! + z! * z!) - 1.1) < 0.3 && Math.abs(y!) < 13);
  // One that the mesh resolves is told once, by the piece that is left out.
  assert.equal(wide!.notes.length, 1);
  assert.match(wide!.notes[0]!.detail, /^A cavity of/u);
});

test("a part that the assembly does not name is named", (): void => {
  const notes = (sketches: ReturnType<typeof cross>): string[] => buildHumanSurface(joined(1), sketches).notes.map(({ node }) => node);
  assert.deepEqual(notes(cross(1)), []);
  assert.deepEqual(notes({ ...cross(1), tail: rod(0, 1, 9) }), ["tail"]);
});

test("hiding the unequal lids preserves both sides of the head", (): void => {
  const { rows, start, end, ...rest } = rod(1, 4, 12);
  const shift = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x + 2, y, z];
  const head = { ...rest, rows: rows.map((row) => row.map(shift)), start: shift(start!), end: shift(end!) };
  const sketches = { head, lids: rod(0, 1, 3), "lids.right": rod(0, 2, 3) };
  assert.equal(composeHumanSkin("head", sketches).mirror, undefined);
  const surface = buildHumanSurface("head", sketches);
  const across = surface.positions.filter((_, i) => i % 3 === 2);
  // In the skin frame the 2 mm left shift is negative Z. A mirrored half has centre zero.
  assert.ok(nclose((Math.max(...across) + Math.min(...across)) / 2, -0.002, head.detail / 1000));
});

test("a part that is missing or has no breadth is refused by name", (): void => {
  const { trunk, arm } = cross(1);
  assert.throws(() => buildHumanSurface(joined(1), { trunk: trunk! }), /Missing part: arm/u);
  const { half: _, ...bare } = arm!;
  assert.throws(() => buildHumanSurface(joined({ share: 1, of: ["arm"] }), { trunk: trunk!, arm: bare }), /without a breadth: arm/u);
});

for (const count of [16, 32])
  test(`Registration skips loft normals before sealing a ${count}-section rod`, (): void => {
    const length: number = count / 2;
    const arm = rod(1, 4, length);
    const rows = Array.from({ length: count }, (_, i) =>
      arm.rows[2]!.map(([x, , z]): AutoMovieVector3Tuple => [x, i - length, z]));
    const parts = { arm: { ...arm, rows } };
    const drawn = buildHumanSurface("arm", parts);
    assert.equal(drawn.normals.byteLength, 8 * drawn.positions.length);
    assert.ok(drawn.normals.some((x) => x !== 0));
    const { normals, ...expected } = drawn;
    const registered: Omit<IHumanSurface, "normals"> & Partial<Pick<IHumanSurface, "normals">> = buildHumanSurface("arm", parts, "deferNormals");
    const { normals: discarded, ...actual } = registered;
    assert.deepEqual(actual, expected);
    assert.deepEqual(buildHumanSurface("arm", parts).normals, normals);
    assert.equal(discarded?.byteLength ?? 0, 0);
  });
