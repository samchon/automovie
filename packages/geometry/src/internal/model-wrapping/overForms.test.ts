import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShape, IAutoMovieModelShapeStrap, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "../model-form/modelForms";
import type { IModelInput } from "../model-runtime/IModelInput";
import { modelResult } from "../model-runtime/modelResult";
import { placeModel } from "../model-runtime/placeModel";
import { boxCorners, distance } from "../vectors/vector3";

type Over = IAutoMovieModelShapeStrap.IOver["over"];
type Layout = ReturnType<typeof modelResult<ReturnType<typeof placeModel>>>;

const brick = (min: IAutoMovieVector3, max: IAutoMovieVector3): IAutoMovieModelShape =>
  ({ type: "convex", points: boxCorners(min, max) });

/** A block of two metres at the origin, and a second one two metres beside it. */
const block: IAutoMovieModelShape = brick({ x: -1, y: -1, z: -1 }, { x: 1, y: 1, z: 1 });
const beside: IAutoMovieModelShape = brick({ x: 3, y: -1, z: -1 }, { x: 5, y: 1, z: 1 });

const at = (x: number, y: number, z: number): Over["anchors"][number] => ({ part: null, offset: { x, y, z } });

function layout(
  over: Over, supports: Record<string, IAutoMovieModelShape>, segments: number,
  section: IAutoMovieModelShapeStrap.IRound | IAutoMovieModelShapeStrap.IFlat = { radius: 0.125 },
): Layout {
  const shape: IAutoMovieModelShapeStrap = { type: "strap", over, ...section, gap: 0.125, segments };
  const input: IModelInput = {
    id: "fit", name: "fit", family: "fit", dimensions: {}, stands: false, physics: null,
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [{ id: "wrap", shape }, ...Object.entries(supports).map(([id, support]) => ({ id, shape: support }))],
    connections: [], joints: [], sites: [], lines: [], images: [], materials: [], fragments: [],
  };
  return modelResult("model.assembly", (issues) => placeModel(input, (form, physical, index) =>
    issues.take(modelForms({ shape: form, physical }), ["parts", index, "shape"]), issues));
}

/** The ends of the bars in the order of the run. */
function ends(result: Layout, axis: "x" | "y" = "y"): IAutoMovieVector3[] {
  assert.ok(result.value);
  const { anchor, placed } = result.value;
  const end = (feature: number, side: "min" | "max"): IAutoMovieVector3 =>
    anchor({ part: { path: ["wrap"], feature }, align: { [axis]: side } }).translation;
  const count: number = placed.get("wrap")!.forms.length;
  const points: IAutoMovieVector3[] = [end(0, "min")];
  for (let i: number = 0; i < count; ++i) {
    assert.ok(vclose(end(i, "min"), points.at(-1)!, 1e-9), `bar ${i} starts where the one before it ends`);
    points.push(end(i, "max"));
  }
  return points;
}

const run = (points: readonly IAutoMovieVector3[]): number =>
  points.slice(1).reduce((sum, point, i) => sum + distance(points[i]!, point), 0);

/** Kinds of what the strap itself tells. */
const kinds = (result: Layout): string[] => result.success ? [] : result.errors.map(({ kind }) => kind);

/** Least distance of a bar in the plane `y = 0` from the block at the origin, read at 200 places of it. */
function clearance(points: readonly IAutoMovieVector3[]): number {
  let least: number = Infinity;
  for (let i: number = 1; i < points.length; ++i) for (let k: number = 0; k <= 200; ++k) {
    const x: number = points[i - 1]!.x + ((points[i]!.x - points[i - 1]!.x) * k) / 200;
    const z: number = points[i - 1]!.z + ((points[i]!.z - points[i - 1]!.z) * k) / 200;
    least = Math.min(least, Math.hypot(Math.max(0, Math.abs(x) - 1), Math.max(0, Math.abs(z) - 1)));
  }
  return least;
}

/**
 * Strap 0.25 from the block. From (2, 0) the tangent of the circle of 0.25 round the edge at (1, 1) is
 * sqrt(2 - 1/16) long and leaves at asin(0.25 / sqrt(2)) beyond the 45 degrees to the edge. By symmetry the
 * strap over the block is two tangents, two arcs of that angle and the 2 between the edges.
 */
const OVER_BLOCK: number = 2 * (Math.sqrt(2 - 1 / 16) + 0.25 * (Math.PI / 4 + Math.asin(0.25 / Math.SQRT2))) + 2;

test("a taut strap over a block is as short as the tangents and arcs of its edges", (): void => {
  const result: Layout = layout({ parts: ["block"], anchors: [at(-2, 0, 0), at(0.5, 0, 3), at(2, 0, 0)], taut: true }, { block }, 64);
  assert.deepEqual(kinds(result), []);
  const points: IAutoMovieVector3[] = ends(result);
  assert.equal(points.length, 65);
  assert.ok(vclose(points[0]!, { x: -2, y: 0, z: 0 }, 1e-9) && vclose(points[64]!, { x: 2, y: 0, z: 0 }, 1e-9));
  // The bars touch a round edge from outside, so their run is a little longer than the arc.
  assert.ok(run(points) > OVER_BLOCK - 0.002 && run(points) < OVER_BLOCK + 0.02,
    `${run(points)} for ${OVER_BLOCK}, clearance ${clearance(points)}, stations ${JSON.stringify(points.filter((_, i) => i % 8 === 0))}`);
  assert.ok(clearance(points) >= 0.25 - 0.0015);
});

test("a held strap passes each of its places and a taut one does not", (): void => {
  const anchors: Over["anchors"] = [at(-2, 0, 0), at(0, 0, 3), at(2, 0, 0)];
  const held: IAutoMovieVector3[] = ends(layout({ parts: ["block"], anchors }, { block }, 16));
  assert.ok(held.some((point) => vclose(point, { x: 0, y: 0, z: 3 }, 1e-9)));
  const taut: IAutoMovieVector3[] = ends(layout({ parts: ["block"], anchors, taut: true }, { block }, 16));
  assert.ok(Math.max(...taut.map(({ z }) => z)) < 1.3, JSON.stringify(taut));
});

test("a strap over two parts is straight across the hollow between them", (): void => {
  const result: Layout = layout(
    { parts: ["block", "beside"], anchors: [at(-2, 0, 0), at(2, 0, 4), at(6, 0, 0)], taut: true }, { block, beside }, 64);
  assert.deepEqual(kinds(result), [], result.success ? undefined : JSON.stringify(result.errors));
  for (const { x, z } of ends(result)) if (x > 1 && x < 3) assert.ok(nclose(z, 1.25, 0.005), `${z} at ${x}`);
});

test("a closed strap round a block has the run of its sides and one turn of its corners", (): void => {
  const anchors: Over["anchors"] = [at(2, 0, 0), at(0, 0, 2), at(-2, 0, 0), at(0, 0, -2)];
  const result: Layout = layout({ parts: ["block"], anchors, closed: true, taut: true }, { block }, 128);
  assert.deepEqual(kinds(result), [], result.success ? undefined : JSON.stringify(result.errors));
  const points: IAutoMovieVector3[] = ends(result);
  assert.ok(vclose(points[0]!, points.at(-1)!, 1e-9));
  assert.ok(nclose(run(points), 8 + 2 * Math.PI * 0.25, 0.03), `${run(points)}`);
});

test("a flat strap lies on its part with its width and its outer side away from it", (): void => {
  const result: Layout = layout({ parts: ["block"], anchors: [at(-0.5, 0, 1), at(0.5, 0, 1)] }, { block }, 2,
    { width: 0.5, thickness: 0.25 });
  assert.deepEqual(kinds(result), []);
  const points: IAutoMovieVector3[] = ends(result, "x");
  // Half of its thickness above the space of 0.125.
  for (const [i, x] of [-0.5, 0, 0.5].entries()) assert.ok(vclose(points[i]!, { x, y: 0, z: 1.25 }, 1e-6));
  const face = (feature: number, y: "min" | "max"): IAutoMovieVector3 =>
    result.value!.anchor({ part: { path: ["wrap"], feature }, align: { y } }).translation;
  assert.ok(nclose(face(0, "min").z, 1.125, 1e-6) && nclose(face(1, "max").z, 1.375, 1e-6));
});

test("a flat strap across a hollow tells how near its edges come", (): void => {
  // A gutter along x: its two flanks stand at y = 0.3 and y = -0.3 beside a floor at 0.
  const gutter: Record<string, IAutoMovieModelShape> = {
    floor: brick({ x: -2, y: -1, z: -1 }, { x: 2, y: 1, z: 0 }),
    left: brick({ x: -2, y: 0.3, z: 0 }, { x: 2, y: 1, z: 1 }),
    right: brick({ x: -2, y: -1, z: 0 }, { x: 2, y: -0.3, z: 1 }),
  };
  const result: Layout = layout({ parts: ["floor", "left", "right"], anchors: [at(-1, 0, 0), at(1, 0, 0)] }, gutter, 1,
    { width: 0.5, thickness: 0.25 });
  // The edges at 0.25 are 0.05 from flanks at 0.3, which is 0.075 less than the space of 0.125.
  assert.deepEqual(kinds(result), ["missed"]);
  assert.ok(!result.success && nclose(result.errors[0]!.value as number, 0.075, 1e-6));
  assert.equal(ends(result, "x").length, 2);
});

test("a strap that states what cannot be is drawn as near to it as it comes", (): void => {
  // The straight ways between these places pass the edges of the block at 0.277.
  const over: Over = { parts: ["block"], anchors: [at(-2, 0, 0), at(0, 0, 3), at(2, 0, 0)] };
  const cases: [Over, number, string, number][] = [
    // One support does not exist, and the other still carries it.
    [{ ...over, parts: ["block", "nowhere"] }, 8, "range", 8],
    [{ ...over, anchors: [over.anchors[0]!, over.anchors[0]!, ...over.anchors.slice(1)] }, 8, "duplicate", 8],
    // Opposite places on a ball are as far apart by every way.
    [{ parts: ["ball"], anchors: [at(-1, 0, 0), at(1, 0, 0)] }, 8, "undecided", 8],
    // A small loop on the top of a ball has nothing that holds it there.
    [{ parts: ["ball"], anchors: [at(0.3, 1, 0), at(-0.2, 1, 0.3), at(-0.2, 1, -0.3)], closed: true, taut: true }, 9, "missed", 9],
    [over, 1, "range", 2],
  ];
  for (const [stated, segments, kind, bars] of cases) {
    const result: Layout = layout(stated, { block, ball: { type: "sphere", radius: 1 } }, segments);
    assert.deepEqual(kinds(result), [kind], JSON.stringify(result.success ? stated : result.errors));
    assert.equal(ends(result).length, bars + 1);
  }
  assert.ok(!layout({ ...over, anchors: [] }, { block }, 8).value!.placed.has("wrap"));
});
