import type { IAutoMovieHumanHeadSection } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadVaultCranial } from "./humanHeadVaultCranial";

const section: IAutoMovieHumanHeadSection = {
  t: 0,
  tilt: 0,
  axis: 10,
  crown: 110,
  back: -70,
  width: 75,
  powerBack: 2,
  taper: 0,
  brow: 0,
  tube: 0,
  front: 100,
  waist: 0,
  face: 0,
  powerFace: 2,
  union: 0,
  station: 0,
};

test("Cranial radius from the vault's axis reaches each apex", () => {
  assert.ok(Math.abs(humanHeadVaultCranial(section, 10, 0) - 100) < 1e-9);
  assert.ok(Math.abs(humanHeadVaultCranial(section, 10, Math.PI) - 80) < 1e-9);
  assert.ok(Math.abs(humanHeadVaultCranial(section, 10, Math.PI / 2) - 75) < 1e-9);
});

test("Cranial radius from the axis is the ellipse's polar radius", () => {
  const theta: number = 0.7;
  const expected: number =
    1 / Math.hypot(Math.cos(theta) / 100, Math.sin(theta) / 75);
  assert.ok(Math.abs(humanHeadVaultCranial(section, 10, theta) - expected) < 1e-9);
});

test("Cranial radius from an off-axis origin is the ray's crossing", () => {
  // From 40 mm forward of the axis, straight sideways: x = 30 in the front
  // half's frame, a share of 0.4 of its length, so z = 75 sqrt(1 - 0.16).
  const r: number = humanHeadVaultCranial(section, 50, Math.PI / 2);
  assert.ok(Math.abs(r - 75 * Math.sqrt(1 - 0.16)) < 1e-9);
});
