import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelReader, IAutoMovieModelSweepRequest,
  IAutoMoviePhysicalShape, IAutoMoviePhysicalShapeBox,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelInput } from "../model-runtime/IModelInput";
import { modelReader } from "../model-runtime/modelReader";
import { identity } from "../rigid-transforms/transform/identity";
import { assembleTestModel } from "../test/model/assembleTestModel";

function reader(input: Pick<IModelInput, "parts" | "connections" | "joints">): IAutoMovieModelReader {
  return modelReader(assembleTestModel({
    id: "test", family: "case", name: "case", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    sites: [], materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 2, material: "wood" }, ...input,
  }),
  { tables: ["sweep"], sites: [] });
}

function block(x: number, y: number, z: number, height: number = 1): IAutoMoviePhysicalShapeBox {
  return { kind: "box", id: "load", material: "paper", halfExtents: { x: 0.5, y: height / 2, z: 0.5 },
    transform: { position: { x, y, z }, rotation: identity().rotation } };
}

function run(start: number, end: number, ...obstacles: IAutoMoviePhysicalShape[]): IAutoMovieModelSweepRequest {
  return { type: "sweep", start: { drive: [start] }, end: { drive: [end] }, obstacles };
}

function lid(): IAutoMovieModelReader {
  const shape = { type: "box", width: 2, depth: 2, height: 0.125 } as const;
  return reader({
    parts: [{ id: "floor", shape }, { id: "lid", shape }],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "max", z: "min" } } },
      { parent: { part: null, offset: { y: 1 } }, child: { part: "lid", align: { y: "min", z: "min" } } },
    ],
    joints: [{ id: "drive", kind: "hinge", travel: 95, carries: ["lid"],
      at: { part: null, offset: { y: 1 }, facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } } }],
  });
}

test("the stationary floor supports both loads while the closing lid meets only the tall one", (): void => {
  const low = block(0, 0.25, 1, 0.5);
  const tall = block(0, 0.75, 1, 1.5);
  const [clear, hit, held, open, end] = lid().batch([
    run(95, 0, low), run(95, 0, tall), run(0, 0, tall), run(0, 95, tall), run(95, 0, block(0, 0.5, 1)),
  ]);
  assert.ok(clear.success && held.success && hit.success && open.success && end.success);
  assert.equal(clear.value.phase, null);
  assert.equal(held.value.part, null);
  // The near top edge sits 0.5 m forward and 0.5 m above the hinge.
  // The lower face first reaches that edge at 45 degrees.
  assert.equal(hit.value.part, "lid");
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 50 / 95, Number.EPSILON));
  assert.equal(open.value.phase, 0);
  assert.equal(end.value.phase, 1);
});

test("a suspended obstacle intersects only the interior of the turn", (): void => {
  const obstacle = block(0, 1.375, 1, 0.25);
  const [before, through, after] = lid().batch([run(95, 60, obstacle), run(95, 0, obstacle), run(1, 0, obstacle)]);
  assert.ok(before.success && through.success && after.success);
  assert.equal(before.value.phase, null);
  assert.equal(after.value.phase, null);
  assert.ok(through.value.phase !== null && nclose(through.value.phase, 50 / 95, Number.EPSILON));
});

test("a short turn retains its contact phase when both angles nearly equal the contact angle", (): void => {
  const step: number = 2 ** -47; // One binary64 step at 45 degrees.
  const hit = lid().read(run(45 + step, 45 - step, block(0, 0.75, 1, 1.5)));
  assert.ok(hit.success);
  assert.equal(hit.value.phase, 0.5);
});

test("both hinge stops and independent obstacle faults are reported in request order", (): void => {
  const invalid = block(0, 1, 1, 0);
  const [bad, empty, good] = lid().batch([run(96, -1, invalid, invalid), run(96, 0), run(95, 0)]);
  assert.ok(!bad.success && !empty.success && good.success);
  assert.deepEqual(bad.errors.map((e) => e.segments),
    [["start", "drive", 0], ["end", "drive", 0], ["obstacles", 0], ["obstacles", 1]]);
  assert.deepEqual(empty.errors.map((e) => e.segments), [["start", "drive", 0]]);
  // Without a readable obstacle nothing is met on the way as asked.
  for (const { value } of [bad, empty]) assert.deepEqual(value, { type: "sweep", phase: null, part: null });
  assert.equal(good.value.phase, null);
});

function slide(ids: string[]): IAutoMovieModelReader {
  return reader({
    parts: ids.map((id: string) => ({ id, shape: { type: "box" as const, width: 1, height: 1, depth: 1 } })),
    connections: ids.map((id: string) => ({
      parent: { part: null, offset: { y: id === "upper" ? 1 : -1 } }, child: { part: id },
    })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel: 4, carries: ["upper", "lower"] }],
  });
}

test("simultaneous hits follow drawing order independently of obstacle and joint lists", (): void => {
  const a = block(2, 1, 0);
  const b = block(2, -1, 0);
  for (const ids of [["lower", "upper"], ["upper", "lower"]]) {
    const [forward, reversed, returning] = slide(ids).batch([
      run(0, 4, a, b), run(0, 4, b, a), run(4, 0, b, block(3, 1, 0)),
    ]);
    assert.ok(forward.success && reversed.success && returning.success);
    assert.equal(forward.value.part, ids[0]);
    assert.equal(reversed.value.part, ids[0]);
    assert.equal(forward.value.phase, 0.25);
    assert.equal(returning.value.phase, 0);
    assert.equal(returning.value.part, "upper");
  }
});

test("a grazing slide distinguishes the next representable positive gap", (): void => {
  const r = slide(["upper", "lower"]);
  const [touch, gap, inside] = r.batch([run(0, 4, block(2, 1, 1)),
    run(0, 4, block(2, 1, 1 + Number.EPSILON)), run(0, 4, block(2, 1, 1 - Number.EPSILON / 2))]);
  assert.ok(touch.success && gap.success && inside.success);
  assert.equal(touch.value.phase, 0.25);
  assert.equal(gap.value.phase, null);
  assert.equal(inside.value.phase, 0.25);
});

test("a skew cube meets the slider on an edge cross axis", (): void => {
  // FCL ae86ecde test/test_fcl_box_box.cpp:420-447. The two unit
  // cubes meet when their centres differ by (1, 0, 1). The slider
  // first covers 1/8 m of its 4 m stroke.
  const cube = block(1.125, 1, 1);
  const s: number = Math.sin(Math.PI / 8);
  const c: number = Math.cos(Math.PI / 8);
  cube.transform.rotation = { x: -s * s, y: -s * c, z: c * s, w: c * c };
  const hit = slide(["upper", "lower"]).read(run(0, 4, cube));
  assert.ok(hit.success && hit.value.phase !== null);
  assert.ok(nclose(hit.value.phase, 1 / 32, Number.EPSILON));
});

test("a ball meets a sliding part before a box that is met later, and gives way to an exact tie", (): void => {
  const r = slide(["lower", "upper"]);
  const shape: IAutoMoviePhysicalShape = { kind: "sphere", id: "ball", material: "wood", radius: 0.5,
    transform: block(3, 1, 0).transform };
  const [early, late, clear, tie] = r.batch([run(0, 4, block(4, -1, 0), shape), run(0, 4, shape, block(2, -1, 0)),
    run(0, 4, { ...shape, transform: block(3, 1, 2).transform }), run(0, 4, shape, block(3, -1, 0))]);
  assert.ok(early.success && late.success && clear.success && tie.success);
  // The ball's near side lies at 2.5 m, which the face half a metre ahead reaches after 2 of 4 m.
  assert.equal(early.value.part, "upper");
  assert.ok(early.value.phase !== null && nclose(early.value.phase, 0.5, 1e-6));
  assert.equal(late.value.phase, 0.25);
  assert.equal(clear.value.phase, null);
  assert.equal(tie.value.part, "lower");
});

const CUBE = { type: "box", width: 1, height: 1, depth: 1 } as const;

test("a part on two slides goes as far as both together", (): void => {
  const r = reader({
    parts: [{ id: "lower", shape: CUBE }, { id: "upper", shape: CUBE }],
    connections: ["lower", "upper"].map((id, i) => ({ parent: { part: null, offset: { y: 2 * i - 1 } }, child: { part: id } })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel: 4, carries: ["lower"] },
      { id: "more", kind: "slider", at: { part: null }, travel: 2, carries: ["upper"], rides: "drive" }],
  });
  const request = (x: number, y: number): IAutoMovieModelSweepRequest => ({ type: "sweep",
    start: {}, end: { drive: [4], more: [2] }, obstacles: [block(x, y, 0)] });
  const [hit, beyond, below] = r.batch([request(4, 1), request(7.5, 1), request(3, -1)]);
  assert.ok(hit.success && beyond.success && below.success);
  // The face starts at 0.5 m and has 3 of its 6 m to go.
  assert.equal(hit.value.part, "upper");
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 0.5, 1e-6));
  assert.equal(beyond.value.phase, null);
  assert.equal(below.value.part, "lower");
  assert.ok(below.value.phase !== null && nclose(below.value.phase, 0.5, 1e-6));
});

test("a lid on two hinges of one axis closes by the sum of their turns", (): void => {
  const shape = { type: "box", width: 2, depth: 2, height: 0.125 } as const;
  const at = { part: null, offset: { y: 1 }, facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } };
  const r = reader({
    parts: [{ id: "pin", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }, { id: "lid", shape }],
    connections: [
      { parent: { part: null, offset: { x: 10, y: 1 } }, child: { part: "pin" } },
      { parent: { part: null, offset: { y: 1 } }, child: { part: "lid", align: { y: "min", z: "min" } } },
    ],
    joints: [{ id: "drive", kind: "hinge", travel: 50, carries: ["pin"], at },
      { id: "more", kind: "hinge", travel: 45, carries: ["lid"], rides: "drive", at }],
  });
  const hit = r.read({ type: "sweep", start: { drive: [50], more: [45] }, end: {}, obstacles: [block(0, 0.75, 1, 1.5)] });
  assert.ok(hit.success);
  assert.equal(hit.value.part, "lid");
  // The same corner as for the single hinge, met at 45 of 95 degrees. A micrometre of gap at
  // 0.7 m from the axis is below 1e-4 degrees.
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 50 / 95, 1e-5));
});

test("a follower that waits for its leader is met where its table has begun to move it", (): void => {
  const r = reader({
    parts: [{ id: "lower", shape: CUBE }, { id: "upper", shape: CUBE }],
    connections: ["lower", "upper"].map((id, i) => ({ parent: { part: null, offset: { y: 2 * i - 1 } }, child: { part: id } })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel: 4, carries: ["lower"] },
      { id: "late", kind: "slider", at: { part: null }, travel: 2, carries: ["upper"], follows: {
        type: "pickup", id: "drive", point: { part: "lower" }, against: { part: "upper", offset: { x: 2 } } } }],
  });
  const hit = r.read(run(0, 4, block(2.5, 1, 0)));
  assert.ok(hit.success);
  assert.equal(hit.value.part, "upper");
  // It waits for 2 m and then needs 1.5 m, so the leader stands at 3.5 of 4 m.
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 0.875, 1e-6));
});

test("a moving part without a collider is told and the others are swept", (): void => {
  const r = reader({
    parts: [{ id: "lower", shape: CUBE }, { id: "upper", shape: CUBE, drawn: true }],
    connections: ["lower", "upper"].map((id, i) => ({ parent: { part: null, offset: { y: 2 * i - 1 } }, child: { part: id } })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel: 4, carries: ["lower", "upper"] }],
  });
  const hit = r.read(run(0, 4, block(2, -1, 0)));
  assert.ok(!hit.success);
  assert.deepEqual(hit.errors.map((error) => error.segments), [["parts", 1]]);
  assert.deepEqual(hit.value, { type: "sweep", phase: 0.25, part: "lower" });
});
