import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { IAutoMovieColor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import { dyeHumanHair } from "../scalp-hair/dyeHumanHair";
import type { HumanHairColor } from "./HumanHairColor";
import type { IHumanHairBlend } from "./IHumanHairBlend";
import { blendHumanHair } from "./blendHumanHair";
import { humanHairTint } from "./humanHairTint";
import { resolveHumanHairPigment } from "./resolveHumanHairPigment";
import { settleHumanHairColor } from "./settleHumanHairColor";

test("either pigment darkens hair from white, eumelanin evenly and pheomelanin toward red", (): void => {
  const mix = (eumelanin: number, pheomelanin: number): IAutoMovieColor =>
    resolveHumanHairPigment({ eumelanin, pheomelanin, white: 0 }).base;
  const white: IAutoMovieColor = humanHairTint("white");
  const bare: IAutoMovieColor = mix(0, 0);
  for (const channel of ["r", "g", "b"] as const) {
    assert.ok(nclose(bare[channel], white[channel], 1e-12));
    assert.ok(mix(0.2, 0)[channel] < white[channel] && mix(3, 0)[channel] < mix(0.2, 0)[channel]);
    // Absorption adds, so the squared depth of both is the sum of their squared depths.
    const depth = (color: IAutoMovieColor): number => {
      const absorption: number = AutoMovieGeometryMath.log(white[channel] / color[channel]);
      return absorption * absorption;
    };
    assert.ok(nclose(depth(mix(1, 2)), depth(mix(1, 0)) + depth(mix(0, 2)), 1e-9));
  }
  const [dark, red]: IAutoMovieColor[] = [mix(1, 0), mix(0, 1)];
  assert.ok(red!.r / red!.b > dark!.r / dark!.b);
});

test("a share of 0.05 leaves one hair in twenty white, and a dye lies between its ends", (): void => {
  const own: HumanHairColor = {
    eumelanin: 1, pheomelanin: 0.2, white: 0.05, dye: { color: "#8040c0", strength: 1, from: 0.5, to: 1 },
  };
  const blend: IHumanHairBlend = blendHumanHair(own)!;
  const random: IHumanHairRandom = createHumanHairRandom(1);
  const keys: number[] = Array.from({ length: 40_000 }, (): number => {
    random.next();
    return random.key();
  });
  const bare: number = keys.filter((key: number): boolean =>
    nclose(dyeHumanHair(key, blend, 0)[0], blend.white[0], 1e-9)).length;
  assert.ok(Math.abs(bare / keys.length - 0.05) < 0.005, `${bare / keys.length}`);
  dyeHumanHair(keys[0]!, blend, 0.75).forEach((value: number, c: number): void =>
    assert.ok(nclose(value, blend.dye!.colour[c]!, 1e-9)));
});

test("a colour outside its ranges is drawn at the nearest one and named", (): void => {
  const findings: IHumanAppearanceFinding[] = [];
  const fine: HumanHairColor = { eumelanin: 1, pheomelanin: 0, white: 0 };
  assert.equal(settleHumanHairColor("hair.color", fine, findings), fine);
  assert.equal(settleHumanHairColor("hair.color", "red", findings), "red");
  assert.deepEqual(findings, []);
  assert.deepEqual(settleHumanHairColor("hair.color", {
    eumelanin: 11, pheomelanin: 0, white: 2, dye: { color: "blue", strength: 1, from: 0, to: 1 },
  }, findings), { eumelanin: 10, pheomelanin: 0, white: 1 });
  assert.deepEqual(findings.map(({ path }): string => path), ["hair.color.eumelanin", "hair.color.white", "hair.color.dye.color"]);
});
