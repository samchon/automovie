import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { shapeHumanLimb } from "./shapeHumanLimb";

const RADIUS: number = 50;

/** A limb of three equal stations, of which the middle one may state its depth behind the bones. */
function shape(behind?: number): IHumanLimbSkin {
  const stations: IHumanLimbForm.IStation[] = [0, 1, 2].map((place) => ({
    place, girth: {}, ratio: 1.2, square: 0, side: 0, front: 0.1, ...(place === 1 && behind !== undefined ? { behind } : {}),
  }));
  return shapeHumanLimb({ stations, swellings: {}, reach: { from: 0, root: 0, to: 2, depth: 0 } }, stations.map(() => RADIUS), {});
}

/** Way from the bones back to the skin. */
const back = (skin: IHumanLimbSkin, place: number): number => skin.radius(place, 270) - skin.middle(place)[1];

test("a station's depth behind the bones is what it states", (): void => {
  assert.ok(Math.abs(back(shape(0.9), 1) - 0.9 * RADIUS) < 1e-9);
  assert.ok(Math.abs(back(shape(1.2), 1) - 1.2 * RADIUS) < 1e-9);
});

test("it changes nothing before the bones, beside them or at the other stations", (): void => {
  const [plain, flat] = [shape(), shape(0.9)];
  for (const place of [0, 1, 2]) for (const direction of [0, 45, 90, 135, 180])
    assert.ok(Math.abs(plain.radius(place, direction) - flat.radius(place, direction)) < 1e-9);
  for (const place of [0, 2]) assert.ok(Math.abs(back(plain, place) - back(flat, place)) < 1e-9);
});

test("a station that states none is an ellipse, as deep behind its middle as before it", (): void => {
  const skin: IHumanLimbSkin = shape();
  for (const place of [0, 0.4, 1, 1.7]) for (const direction of [30, 60, 90])
    assert.ok(Math.abs(skin.radius(place, direction) - skin.radius(place, -direction)) < 1e-9);
});
