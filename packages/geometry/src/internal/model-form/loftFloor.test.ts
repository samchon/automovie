import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieModelShapeLoft, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertClosedCells } from "../test/model/assertClosedCells";
import { modelForms } from "./modelForms";
import { ovalForm } from "./ovalForm";

test("a shifted hollow loft fills the floor once and leaves its cavity open", () => {
  // Four equal-angle samples make a diamond of area 2ab. Its mean
  // squared distance from the Y axis is (a² + b²) / 6.
  for (const [a, b, h, floor, x, z] of [
    [2, 1, 4, 1, 3, -4], [1, 3, -2, 1, -2, 1], [0.5, 1, 2, 1.5, 0, 0],
  ] as const) {
    const rows = (scale: number) => [0, h / 2, h].map((y) => ({
      y, radius: { x: a * scale, z: b * scale }, middle: [x, z] as const, segments: 4,
    }));
    const shape: IAutoMovieModelShapeLoft = {
      type: "loft", closed: true, outer: rows(1), inner: rows(0.5), floorThickness: floor,
    };
    const built = modelForms({ shape, physical: true });
    assert.ok(built.success, JSON.stringify(built.success || built.errors));
    assertClosedCells(built.value);
    const height: number = Math.abs(h);
    const whole: number = 2 * a * b * height;
    const empty: number = a * b * (height - floor) / 2;
    const expected: number = whole - empty;
    const centre = {
      x, y: (whole * h - empty * (h + Math.sign(h) * floor)) / (2 * expected), z,
    };
    const first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let volume: number = 0;
    let trace: number = 0;
    for (const form of built.value) {
      const { volume: v, centroid: p, unit } = form;
      volume += v;
      first.x += v * p.x;
      first.y += v * p.y;
      first.z += v * p.z;
      const dx: number = p.x - x;
      const dz: number = p.z - z;
      trace += v * (unit.x + unit.y + unit.z + 2 * (dx * dx + p.y * p.y + dz * dz));
    }
    assert.ok(nclose(volume, expected, 1e-12));
    assert.ok(vclose({ x: first.x / volume, y: first.y / volume, z: first.z / volume }, centre, 1e-12));
    const radial: number = (a * a + b * b) / 6;
    const second: number = whole * (radial + h * h / 3)
      - empty * (radial / 4 + (h * h + height * floor + floor * floor) / 3);
    assert.ok(nclose(trace, 2 * second, 1e-12));
  }
});

test("a floor needs a closed wall, a positive depth and room above it", () => {
  const outer = [0, 1].map((y) => ({ radius: 1, y, segments: 4 }));
  const inner = [0, 1].map((y) => ({ radius: 0.5, y, segments: 4 }));
  for (const [closed, floorThickness] of [[true, 0], [true, 1], [false, 0.5]] as const) {
    const result = modelForms({
      physical: true, shape: { type: "loft", outer, inner, closed, floorThickness },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["floorThickness"]]);
    assert.equal(result.value, null);
  }
});

test("translating a solid oval moves its ends and mass frame together", () => {
  const input = {
    type: "oval", from: { part: null }, to: { part: null, offset: { y: 2 } },
    across: 1, along: 0.5,
  } as const;
  const centred = ovalForm(input);
  for (const middle of [[1, 0], [-2, 3], [0, -0.25]] as const) {
    const result = ovalForm({ ...input, middle });
    const [x, z] = middle;
    assert.deepEqual(result.frame.translation, { x, y: 1, z });
    assert.deepEqual(result.ends?.map(({ centre }) => centre), [{ x, y: 0, z }, { x, y: 2, z }]);
    assert.equal(result.volume, centred.volume);
    assert.deepEqual(result.unit, centred.unit);
  }
});
