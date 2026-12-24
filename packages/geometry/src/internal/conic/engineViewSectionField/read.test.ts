import assert from "node:assert/strict";
import { test } from "vitest";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "../engineViewConic/create";
import { value } from "../engineViewConic/value";
import { prepare } from "../engineViewSectionField/prepare";
import { read } from "./read";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

const extents: number[] = [3, 2, 4, 1];
const shoulders: number[] = [0.2, 0.4, 0.6, 0.3];
// The first extent moves with the station: [value, d/ds, d2/ds2].
function prepared(): IAutoMovieViewSectionField.IPrepared {
  const made = prepare(
    [[3, 1, 0], [2, 0, 0], [4, 0, 0], [1, 0, 0]],
    shoulders.map((r: number): [number, number, number] => [r, 0, 0]),
  );
  if (!made.success) throw new Error(made.errors[0]?.reason);
  return made.value;
}
// The numeric section radius with the first extent at 3 + s.
function R(s: number, phi: number): number {
  const local: number[] = [3 + s, ...extents.slice(1)];
  return requireGeometryValue(value(create(local, shoulders, curvatures(NUMBER, local, shoulders)), phi));
}
// Central differences of R over station and phase.
function differences(phi: number): number[] {
  const h: number = 1e-3;
  return [
    R(0, phi),
    (R(h, phi) - R(-h, phi)) / (2 * h),
    (R(0, phi + h) - R(0, phi - h)) / (2 * h),
    (R(h, phi) - 2 * R(0, phi) + R(-h, phi)) / (h * h),
    (R(h, phi + h) - R(h, phi - h) - R(-h, phi + h) + R(-h, phi - h)) / (4 * h * h),
    (R(0, phi + h) - 2 * R(0, phi) + R(0, phi - h)) / (h * h),
  ];
}

test("reads the radial 2-jet over station and phase", (): void => {
  const field = prepared();
  for (const phi of [0.7, 2.3, 3.9, 5.5]) {
    const reading = read(field, phi);
    if (!reading.success) return assert.fail(reading.errors[0]?.reason);
    const expected: number[] = differences(phi);
    assert.ok(Math.abs(reading.value[0] - expected[0]!) < 1e-13, `${phi} value`);
    for (let i: number = 1; i < 6; i++)
      assert.ok(Math.abs(reading.value[i]! - expected[i]!) < 1e-5 * (1 + Math.abs(expected[i]!)), `${phi} [${i}]: ${reading.value[i]} vs ${expected[i]}`);
  }
});

test("reads a circle growing with the station identically a whole turn either way", (): void => {
  // Every extent is 8 and moves at 2 per metre, curving at -1.
  const field = prepare(
    Array.from({ length: 4 }, (): [number, number, number] => [8, 2, -1]),
    Array.from({ length: 4 }, (): [number, number, number] => [Math.SQRT2 - 1, 0, 0]),
  );
  assert.ok(field.success);
  for (const phi of [0, -2 * Math.PI, 2 * Math.PI]) {
    const reading = read(field.value, phi);
    assert.ok(reading.success && reading.value[0] === 8 && reading.value[1] === 2 && reading.value[3] === -1, `phase ${phi}`);
  }
});

test("refuses a preparation whose numeric copy differs from its source", (): void => {
  const field = prepared();
  const quarters = field.geometry.quarters.map((arc) => ({ ...arc }));
  quarters[2] = { ...quarters[2]!, shoulder: quarters[2]!.shoulder + 1e-9 };
  const reading = read({ ...field, geometry: { ...field.geometry, quarters } }, 0.7);
  assert.equal(reading.success, false);
});
