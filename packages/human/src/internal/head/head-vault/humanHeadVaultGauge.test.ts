import type { IAutoMovieHumanHeadSection } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadVaultGauge } from "./humanHeadVaultGauge";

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

test("Vault gauge is one at the front, back and side apexes", () => {
  assert.equal(humanHeadVaultGauge(section, 110, 0), 1);
  assert.equal(humanHeadVaultGauge(section, -70, 0), 1);
  assert.equal(humanHeadVaultGauge(section, 10, 75), 1);
  assert.equal(humanHeadVaultGauge(section, 10, -75), 1);
});

test("Vault gauge is the ellipse's own gauge with separate front and back halves", () => {
  // Front half: semi-axes 100 by 75; back half: 80 by 75.
  assert.ok(
    Math.abs(humanHeadVaultGauge(section, 60, 30) - Math.hypot(0.5, 0.4)) < 1e-15,
  );
  assert.ok(
    Math.abs(humanHeadVaultGauge(section, -30, 45) - Math.hypot(0.5, 0.6)) < 1e-15,
  );
});

test("Vault gauge narrows the front half by the cubic taper", () => {
  const tapered: IAutoMovieHumanHeadSection = { ...section, taper: -0.4 };
  // At half the front length the half width is 75 (1 - 0.4 / 8) = 71.25.
  assert.ok(Math.abs(humanHeadVaultGauge(tapered, 60, 0) - 0.5) < 1e-15);
  const z: number = Math.sqrt(1 - 0.25) * 75 * (1 - 0.4 / 8);
  assert.ok(Math.abs(humanHeadVaultGauge(tapered, 60, z) - 1) < 1e-12);
  // The back half is never tapered.
  assert.ok(Math.abs(humanHeadVaultGauge(tapered, 10 - 80 * 0.6, 75 * 0.8) - 1) < 1e-15);
});

test("Vault gauge holds the taper at a fifth of the width", () => {
  const steep: IAutoMovieHumanHeadSection = { ...section, taper: -5 };
  assert.ok(Math.abs(humanHeadVaultGauge(steep, 110, 15) - Math.SQRT2) < 1e-12);
});
