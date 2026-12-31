import type { IAutoMovieModelDrawing, IAutoMovieModelShapeLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { modelDrawingMesh } from "./modelDrawingMesh";
import { orderDrawingLoop } from "./orderDrawingLoop";
import { orderLoft } from "./orderLoft";

// The first tied key survives even when a disabled key precedes it.
const order = {
  sections: [{ at: 1 }, { at: 0, enabled: 0 }, { at: 0 }, { at: 0 }],
  knots: [{ at: 2 }, { at: 3 }, { at: 0 }, { at: 1 }, { at: 2 }, { at: -1, enabled: 0 }],
};
const surface = (r: number) => [0, 1].map((y) => [
  { x: r, y, z: r }, { x: -r, y, z: r }, { x: -r, y, z: -r }, { x: r, y, z: -r },
]);
const scramble = (r: number) => {
  const rows = surface(r);
  return [1, 1, 0, 1].map((i) => [2, 3, 0, 1, 1, 3].map((k) => rows[i]![k]!));
};

test("one stable ordering restores the same solid, wall and hole before constructing cells", () => {
  for (const kind of ["solid", "wall", "bore"]) {
    const shape = (make: typeof surface): IAutoMovieModelShapeLoft => ({
      type: "loft", outer: make(1),
      ...(kind === "wall" && { inner: make(0.5), closed: true }),
      ...(kind === "bore" && { holes: [make(0.5)] }),
    });
    const plain = shape(surface);
    const supplied = { ...shape(scramble), order };
    assert.deepEqual(orderLoft(supplied), plain);
    const built = AutoMovieGeometryModel.buildForms({ shape: supplied, physical: true });
    assert.ok(built.success, JSON.stringify(built.success || built.errors));
    assert.deepEqual(built, AutoMovieGeometryModel.buildForms({ shape: plain, physical: true }));
    const volume = built.value.reduce((sum, cell) => sum + cell.volume, 0);
    assert.ok(Math.abs(volume - (kind === "solid" ? 4 : 3)) < 1e-12);
  }
});

test("drawing order keeps named corners and matches the explicitly ordered surface", () => {
  const loop = (make: typeof surface): IAutoMovieModelDrawing.ILoop => ({
    name: "rim", sections: make(1).map((row) => ({
      station: row[0]!.y, outline: row.map(({ x, z }) => ({
        point: [x, z], corner: true, mark: [x, z].join(","),
      })),
    })),
  });
  const draw = (rim: IAutoMovieModelDrawing.ILoop) => modelDrawingMesh({
    type: "loft", name: "square", axis: { type: "level", origin: null }, loops: [rim],
  });
  const supplied = { ...loop(scramble), order };
  assert.deepEqual(orderDrawingLoop(supplied), loop(surface));
  assert.deepEqual(draw(supplied), draw(loop(surface)));
  const arc = { center: { x: 0, y: 0 }, radii: { x: 1, y: 1 }, from: 0, to: 360 };
  assert.throws(() => draw({ ...supplied, sections: supplied.sections.map((section) =>
    ({ ...section, outline: [arc] })) }), /point sections/);
});

test("ordering rejects invalid conditions, short or mismatched tables and implicit corners", () => {
  const outer = surface(1);
  for (const bad of [
    { sections: [{ at: 0 }, { at: 1, enabled: 2 }] },
    { sections: [{ at: 0 }, { at: NaN }] },
    { sections: [{ at: 0 }, { at: 0 }] },
    { sections: [{ at: 0 }, { at: 1 }, { at: 2 }] },
    { knots: [{ at: 0 }, { at: 1 }, { at: 1 }, { at: 2, enabled: 0 }] },
    { knots: [{ at: 0 }, { at: 1 }, { at: 2 }] },
  ]) assert.throws(() => orderLoft({ type: "loft", outer, order: bad }), RangeError);
  assert.throws(() => orderLoft({
    type: "loft", outer: [{ y: 0, radius: 1 }, { y: 1, radius: 1 }], order: { knots: order.knots },
  }), /point sections/);
});
