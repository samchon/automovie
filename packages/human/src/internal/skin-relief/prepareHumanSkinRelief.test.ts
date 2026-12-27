import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeHumanTestFace } from "../test/appearance/placeHumanTestFace";
import { HUMAN_PORE } from "./HUMAN_PORE";
import { HUMAN_WRINKLE_ZONE } from "./HUMAN_WRINKLE_ZONE";
import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import type { IHumanWrinkleCurve } from "./IHumanWrinkleCurve";
import { layHumanWrinkleCurves } from "./layHumanWrinkleCurves";
import { prepareHumanSkinRelief } from "./prepareHumanSkinRelief";
import { prepareHumanWrinkles } from "./prepareHumanWrinkles";
import { sampleHumanPores } from "./sampleHumanPores";

const FACES: Readonly<Record<string, IHumanFaceLandmarks>> = {
  narrow: placeHumanTestFace(0.9, 0.95, 1420),
  large: placeHumanTestFace(1.1, 1.05, 1857),
};

describe.each(Object.entries(FACES))("a %s face", (_name, FACE): void => {
  test("a deep line is a valley beside raised shoulders, inside its zone only", (): void => {
    const height: ReturnType<typeof prepareHumanWrinkles> = prepareHumanWrinkles(FACE, 3);
    const line: IHumanWrinkleCurve = layHumanWrinkleCurves(FACE, 3)
      .filter((c: IHumanWrinkleCurve): boolean => c.zone === HUMAN_WRINKLE_ZONE.glabella)
      .sort((a: IHumanWrinkleCurve, b: IHumanWrinkleCurve): number => b.depth - a.depth)[0]!;
    const i: number = 2 * Math.floor(line.along.length / 2);
    const x: number = line.points[i]!;
    const y: number = line.points[i + 1]!;
    const valley: number = height(x, y, 1);
    assert.ok(valley < -line.depth / 5 && valley > -2 * line.depth, String(valley));
    // Another line can cross a shoulder, so it is sought along the middle half of this one.
    let shoulder: number = -Infinity;
    const quarter: number = 2 * Math.floor(line.along.length / 4);
    for (let k: number = quarter; k < 3 * quarter; k += 2)
      shoulder = Math.max(shoulder, height(
        line.points[k]! - Math.sign(x) * 3 * line.width, line.points[k + 1]!, 1,
      ));
    assert.ok(shoulder > 0, String(shoulder));
    // Skin that faces backward and places off the face stay flat.
    assert.equal(height(x, y, -0.25), 0);
    assert.equal(height(x, FACE.menton - 135, 1), 0);
    assert.equal(height(500, y, 1), 0);
    // A step of one micrometre never jumps, so the field has no cut.
    const brow: number = FACE.browPeak[1] + 7;
    let jump: number = 0;
    for (let k: number = -60000; k < 60000; k += 37)
      jump = Math.max(jump, Math.abs(height(k / 1000 + 0.001, brow, 1) - height(k / 1000, brow, 1)));
    assert.ok(jump < 0.01, String(jump));
  });

  test("young skin keeps faint lines and the vermilion has no pores", (): void => {
    const young: ReturnType<typeof prepareHumanSkinRelief> = prepareHumanSkinRelief(FACE, 0, 3);
    const old: ReturnType<typeof prepareHumanSkinRelief> = prepareHumanSkinRelief(FACE, 1, 3);
    const wrinkles: ReturnType<typeof prepareHumanWrinkles> = prepareHumanWrinkles(FACE, 3);
    const places: [number, number][] = [];
    for (let up: number = FACE.menton + 5; up < FACE.foreheadTop; up += 1.3)
      for (let across: number = -40; across < 40; across += 1.7) {
        const angle: number = across / 1000 / FACE.radius;
        const x: number = FACE.radius * AutoMovieGeometryMath.cos(angle);
        const z: number = FACE.radius * AutoMovieGeometryMath.sin(angle);
        const line: number = old(x, up / 1000, z, 1, 1);
        assert.ok(nclose(line, wrinkles(across, up, 1) / 1000, 1e-9));
        places.push([line, young(x, up / 1000, z, 1, 1)]);
      }
    // Young skin has the same lines at one faint share of their depth.
    const [deepest, faint]: [number, number] =
      places.reduce((a: [number, number], b: [number, number]): [number, number] => (b[0] < a[0] ? b : a));
    const share: number = faint / deepest;
    assert.ok(deepest < 0 && share > 0 && share < 0.1, String(share));
    for (const [line, thin] of places) assert.ok(nclose(thin, share * line, 1e-9));
  });

  test("the share of the pores scales them and leaves the lines", (): void => {
    const full: ReturnType<typeof prepareHumanSkinRelief> = prepareHumanSkinRelief(FACE, 0, 3);
    const [none, twice]: ReturnType<typeof prepareHumanSkinRelief>[] =
      [0, 2].map((share: number): ReturnType<typeof prepareHumanSkinRelief> => prepareHumanSkinRelief(FACE, 0, 3, share));
    let pores: number = 0;
    for (let i: number = 0; i < 4000; ++i) {
      // Sixteen lines up the face from the mouth, a third of a millimetre apart.
      const [up, across]: [number, number] = [FACE.mouthLine + 0.31 * (i % 250), 0.31 * Math.floor(i / 250)];
      const at: [number, number, number, number] = [FACE.radius, up / 1000, across / 1000, 1];
      // The vermilion has the lines alone.
      const pore: number = full(...at, 0) - full(...at, 1);
      // A person without pores keeps the lines, and the share of the pores scales them alone.
      assert.equal(none!(...at, 0), full(...at, 1));
      assert.ok(nclose(twice!(...at, 0) - full(...at, 1), 2 * pore, 1e-12));
      if (pore < 0) ++pores;
    }
    assert.ok(pores > 0);
  });
});

test("a plane cuts pores at the measured density, area and depth", (): void => {
  const edge: number = 200;
  // A pore is 0.39 mm wide. Points closer together fall into the same pores and tell nothing new of their share.
  const step: number = 0.3;
  let inside: number = 0;
  let deepest: number = 0;
  const count: number = Math.round(edge / step);
  for (let i: number = 0; i < count; ++i)
    for (let j: number = 0; j < count; ++j) {
      const h: number = sampleHumanPores((i * step) / 1000, 0.0123, (j * step) / 1000, 11);
      assert.ok(h <= 0);
      if (h < 0) ++inside;
      deepest = Math.min(deepest, h);
    }
  // Coverage is 10.99 pores per square centimetre of 0.1186 mm2 each. About
  // 4400 pores of unequal section vary it by under two percent. The 5800 points
  // that fall into one, seldom more than two to a pore, add as much. Two overlapping
  // spheres are counted once.
  const covered: number = inside / (count * count);
  assert.ok(Math.abs(covered / (HUMAN_PORE.perSquareCm / 100 * HUMAN_PORE.areaMm2) - 1) < 0.06, String(covered));
  assert.ok(deepest >= -HUMAN_PORE.depthMm && deepest < -0.02, String(deepest));
});
