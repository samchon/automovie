import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MODEL_SHAPE_FIELD } from "../model-fields/MODEL_SHAPE_FIELD";
import { bindPartPayload } from "../part-model/bindPartPayload";
import { assertClosedCells } from "../test/model/assertClosedCells";
import type { IModelForm } from "./IModelForm";
import { modelForms } from "./modelForms";

type Profile = readonly (readonly [z: number, half: number])[];
type Measure = IAutoMovieModelDeclaration.IExpression<string>;

// The high point is outside the recess. Keep it in the first slot and
// a collinear midpoint in the opposite slot, even where the recess ends.
const OFFSET: Profile = [
  [-1, 0.25], [0, 1], [0.3, 0.775], [0.5, 0.3125],
  [0.7, 0.475], [0.85, 0.3625], [1, 0.25],
];

/** Corresponding samples of the two faces in opposite traversal order. */
function build(first: Profile, last: Profile, length: number): readonly IModelForm[] {
  const row = (profile: Profile, y: Measure) => {
    const face = (sign: number) => profile.map(([z, half]) => ({
      x: { operator: "*" as const, left: sign * half, right: { dimension: "scale" } }, y, z,
    }));
    return [...face(1), ...face(-1).reverse()];
  };
  const shape = bindPartPayload<IAutoMovieModelShapeLoft>({
    type: "loft", outer: [row(first, 0), row(last, { dimension: "length" })],
  }, { scale: 1, length }, { scale: "m", length: "m" }, {}, undefined, MODEL_SHAPE_FIELD);
  for (const section of shape.outer) {
    assert.ok(!("radius" in section));
    let winding: number = 0;
    for (const [i, point] of section.entries()) {
      const next = section[(i + 1) % section.length]!;
      assert.ok("x" in point && "x" in next);
      assert.ok(point.x !== next.x || point.z !== next.z);
      winding += point.x * next.z - next.x * point.z;
    }
    assert.ok(winding > 0);
  }
  const built = modelForms({ shape, physical: true });
  assert.ok(built.success, JSON.stringify(built.success || built.errors));
  assertClosedCells(built.value);
  return built.value;
}

/** Clip the line of increasing X against every cell at the stated height and breadth. */
function halfWidth(forms: readonly IModelForm[], y: number, z: number): number {
  let width: number = 0;
  for (const { cell } of forms) {
    let low: number = -Infinity;
    let high: number = Infinity;
    for (const { normal, offset } of cell!.hull.faces) {
      const side: number = offset - normal.y * y - normal.z * z;
      if (normal.x > 0) high = Math.min(high, side / normal.x);
      else if (normal.x < 0) low = Math.max(low, side / normal.x);
      else if (side < -cell!.hull.tolerance) {
        high = -Infinity;
        break;
      }
    }
    if (low <= high + cell!.hull.tolerance) width = Math.max(width, high);
  }
  return width;
}

test("a loft keeps a face recess, including a ridge outside the cut, in its surface and moments", () => {
  const profiles: Profile[] = [
    [[-1, 0.5], [-0.25, 0.5], [0, 0.25], [0.25, 0.5], [1, 0.5]],
    [[-1, 0.25], [-0.625, 0.53125], [-0.25, 0.8125], [0, 0.5],
      [0.25, 0.8125], [0.625, 0.53125], [1, 0.25]],
    OFFSET,
    [...OFFSET].reverse().map(([z, half]) => [-z, half] as const),
  ];
  for (const [i, profile] of profiles.entries()) {
    const length: number = i + 1;
    const forms = build(profile, profile, length);
    let area: number = 0;
    let radial: number = 0;
    // Integrate each linear half-width over Z. Two Gauss points integrate
    // both w³ and z²w exactly, independent of the tetrahedral partition.
    for (let j: number = 1; j < profile.length; ++j) {
      const [a, left] = profile[j - 1]!;
      const [b, right] = profile[j]!;
      for (const sign of [-1, 1]) {
        const t: number = (1 + sign / Math.sqrt(3)) / 2;
        const z: number = a + t * (b - a);
        const w: number = left + t * (right - left);
        assert.ok(nclose(halfWidth(forms, length / 2, z), w, 1e-12));
        area += (b - a) * w;
        radial += (b - a) * w * (z * z + w * w / 3);
      }
    }
    let volume: number = 0;
    let trace: number = 0;
    for (const form of forms) {
      const { x, y, z } = form.centroid;
      const moment = form.unit;
      volume += form.volume;
      trace += form.volume * (moment.x + moment.y + moment.z + 2 * (x * x + y * y + z * z));
    }
    assert.ok(nclose(volume, area * length, 1e-12));
    assert.ok(nclose(trace, 2 * length * (radial + area * length * length / 3), 1e-12));
  }
});

test("a recess that fades out restores the entire ribbed section at the last station", () => {
  const start: Profile = OFFSET;
  const end: Profile = start.map(([z]) => [z, 1 - 0.75 * Math.abs(z)]);
  const forms = build(start, end, 2);
  for (const z of [-0.8, -0.01, 0, 0.1, 0.4, 0.5, 0.6, 0.9])
    assert.ok(nclose(halfWidth(forms, 2, z), 1 - 0.75 * Math.abs(z), 1e-12));
  assert.ok(nclose(halfWidth(forms, 0, 0.5), 0.3125, 1e-12));
});

test("either shoulder can coincide with the ridge through a fade without doubling a corner", () => {
  const right: Profile = [
    [-1, 0.25], [-0.5, 0.625], [0, 1], [0.25, 0.40625],
    [0.5, 0.625], [0.75, 0.4375], [1, 0.25],
  ];
  const left: Profile = [...right].reverse().map(([z, half]) => [-z, half]);
  for (const start of [right, left]) {
    const end: Profile = start.map(([z]) => [z, 1 - 0.75 * Math.abs(z)]);
    const forms = build(start, end, 2);
    const sign: number = start === right ? 1 : -1;
    for (const y of [0, 1, 2]) {
      assert.ok(nclose(halfWidth(forms, y, 0), 1, 1e-12));
      assert.ok(nclose(halfWidth(forms, y, sign * 0.25), 0.40625 * (1 + y / 2), 1e-12));
    }
    for (let i: number = -16; i <= 16; ++i) {
      const z: number = i / 16;
      assert.ok(nclose(halfWidth(forms, 2, z), 1 - 0.75 * Math.abs(z), 1e-12));
    }
  }
});
