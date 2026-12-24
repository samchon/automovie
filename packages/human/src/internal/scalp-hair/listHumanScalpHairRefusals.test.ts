import type { IAutoMovieHumanScalpHair } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listHumanScalpHairRefusals } from "./listHumanScalpHairRefusals";

const BOB: IAutoMovieHumanScalpHair = { style: "bob", length: 200, curl: "I", hairline: "round", color: "black" };

test("density, lift and recession are admitted within their ranges and named outside them", (): void => {
  assert.deepEqual(listHumanScalpHairRefusals({ ...BOB, density: 10, lift: 0, recession: -20 }), []);
  assert.deepEqual(listHumanScalpHairRefusals({ ...BOB, density: 400, lift: 40, recession: 60 }), []);
  assert.deepEqual(listHumanScalpHairRefusals({ ...BOB, density: NaN, lift: 41, recession: 61 }), [
    "hair.density NaN per square centimetre is outside 10 to 400.",
    "hair.lift 41 mm is outside 0 to 40 mm.",
    "hair.recession 61 mm is outside -20 to 60 mm.",
  ]);
});

test("a cut that does not fall from a part refuses a lift", (): void => {
  const needs: string[] = ["hair.lift needs hair that falls from a part, a bob or a crop past 47 mm."];
  assert.deepEqual(listHumanScalpHairRefusals({ ...BOB, style: "short", length: 60, lift: 20 }), needs);
  assert.deepEqual(listHumanScalpHairRefusals({ ...BOB, style: "crop", length: 47, lift: 20 }), needs);
  assert.deepEqual(listHumanScalpHairRefusals({ ...BOB, style: "crop", length: 60, lift: 20 }), []);
});
