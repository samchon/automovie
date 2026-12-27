import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftAssembly as Assembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { composeHumanSkin } from "./composeHumanSkin";

/** A short octagonal tube in millimetres. The fourth point after the back is the front. */
function tube(places: number[], notch: number): IHumanSkinSketch {
  const ring = [[0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2]] as const;
  return {
    places, suprasternale: notch, detail: 1, start: [0, -6, 0], end: [0, 10, 0],
    rows: places.map((place) => ring.map(([x, z]): AutoMovieVector3Tuple => [x, 4 * (place - 2), z])),
    turns: [{ row: places.indexOf(notch), points: [4] }],
  };
}

function trunk(sketch: IHumanSkinSketch): Assembly.IPart {
  const { tree } = composeHumanSkin("trunk", { trunk: sketch });
  assert.equal(tree.type, "part");
  return tree;
}

test("the notch keeps each side's share of a bone without moving the measured rows", () => {
  // Two different row counts, with a halfway section on either side of the notch.
  const first = tube([1, 2, 2.25, 2.5, 2.75, 3, 4], 2.5);
  const next = tube([1, 2, 2.25, 2.375, 2.75, 2.875, 3, 4], 2.75);
  for (const source of [first, next]) {
    const measured = structuredClone(source);
    const { sketch } = trunk(source);
    assert.deepEqual(source, measured);
    assert.equal(sketch.rows, source.rows);
    assert.equal(sketch.start, source.start);
    assert.equal(sketch.end, source.end);
    const row = source.places!.indexOf(source.suprasternale!);
    assert.deepEqual(sketch.turns, [{ row, points: [4], landmark: "suprasternale" }]);
    const places = sketch.places!;
    assert.deepEqual([places[0], places[1], places[row], ...places.slice(-2)], [1, 2, 2.744, 3, 4]);
    assert.ok(places.every((p, i) => i === 0 || p > places[i - 1]!));
    // Undo the affine map. Each side uses one subtraction, division, product and sum.
    for (const i of [row - 1, row + 1]) {
      const joint = i < row ? 2 : 3;
      const share = (places[i]! - joint) / (2.744 - joint);
      assert.ok(nclose(share, 0.5, 8 * Number.EPSILON));
      assert.ok(nclose(joint + share * (source.suprasternale! - joint), source.places![i]!, 8 * Number.EPSILON));
    }
  }
  const { net } = Assembly.prepareNet(trunk(first));
  const carried = Assembly.carry(net, trunk(next));
  if (carried.incompatible !== null) assert.fail(carried.incompatible.join(", "));
  assert.equal(carried.positions.length, 3 * net.owners.length);
  const { suprasternale: _place, ...other } = tube([1, 2, 2.744, 3, 4], 2.744);
  assert.equal(trunk(other).sketch, other);
  for (const different of [
    other,
    { ...other, turns: [{ row: 2, points: [4], landmark: "cervicale" }] },
    { ...next, turns: [{ row: 4, points: [3] }] },
    tube([1, 2, 3, 3.25, 4], 3.25),
  ]) assert.ok(Assembly.carry(net, trunk(different)).incompatible?.length);
  assert.ok(Assembly.carry(net, trunk(next), { point: [0, 0, 0], normal: [1, 0, 0] }).incompatible?.length);
});

test("reflection shares the addressed sketch and preserves the order of its turns", () => {
  const source = tube([1, 2, 2.5, 3, 4], 2.5);
  const extra = { row: 1, points: [1] };
  const sketch = { ...source, turns: [extra, ...source.turns!] };
  const { tree } = composeHumanSkin({ type: "pair", child: "side", radius: 0 }, { side: sketch });
  assert.ok(tree.type === "union");
  const [left, right] = tree.children;
  assert.ok(left?.type === "part" && right?.type === "part");
  assert.equal(left.sketch, right.sketch);
  assert.equal(left.sketch.turns![0], extra);
  assert.equal(left.sketch.turns![1]!.landmark, "suprasternale");
  assert.throws(() => trunk({ ...source, turns: [extra] }), /measured section/u);
  assert.throws(() => trunk({ ...source, turns: [{ row: 2, points: [4], landmark: "cervicale" }] }), /measured section/u);
  assert.throws(() => trunk(tube([1, 2.75, 2.5, 3, 4], 2.5)), /must rise/u);
});
