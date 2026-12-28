import assert from "node:assert/strict";

import type { IAutoMovieHumanSkinPaint } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { prepareHumanSkinPaint } from "../skin-appearance/prepareHumanSkinPaint";
import type { IHumanSkinPattern } from "./IHumanSkinPattern";
import { prepareHumanSkinPattern } from "./prepareHumanSkinPattern";

// Three coincident squares spanning the phase seam. Two join by request.
// The opposite side remains a separate owner even where positions coincide.
function surface(flip = false): IHumanSkinPattern.ISurface {
  const positions: number[] = [];
  const coordinates: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let owner = 0; owner < 3; ++owner) {
    const first = 4 * owner;
    for (const y of [-1, 1])
      for (const x of [-1, 1]) {
        positions.push(0.01 * x, 0.01 * y, 0);
        normals.push(0, 0, 1);
        coordinates.push(owner, (y + 1) / 2, x * (0.25 - Math.PI));
      }
    for (const v of flip ? [0, 1, 2, 1, 3, 2] : [0, 1, 3, 0, 3, 2]) indices.push(first + v);
  }
  return {
    positions, indices, normals, owners: ["left", "join", "right"], coordinates,
    closed: new Uint8Array(6), filterRadiusMm: new Float64Array(6),
  };
}

const stroke: IAutoMovieHumanSkinPaint.IPattern = {
  at: { owner: "left", station: 0.5, phase: Math.PI },
  widthMm: 12,
  heightMm: 4,
  across: ["join"],
  color: { r: 1, g: 0, b: 0, a: 0.5, hex: null },
  reliefMm: 1,
};

test("skin paint crosses a phase seam and a named join on either diagonal", () => {
  for (const flip of [false, true]) {
    const findings: IHumanAppearanceFinding[] = [];
    const project = prepareHumanSkinPattern(surface(flip), findings);
    for (const phase of [-Math.PI, Math.PI, 3 * Math.PI]) {
      const ask = { ...stroke, at: { ...stroke.at, phase } };
      const normal = project(ask, "pattern")!;
      const turned = project({ ...ask, angle: Math.PI / 2 }, "pattern")!;
      const at: [number, number, number] = flip ? [0, 0.5, 0.5] : [0.5, 0, 0.5];
      const offset: [number, number, number] = flip ? [0.2, 0.3, 0.5] : [0.3, 0.2, 0.5];
      assert.equal(normal.sample(0, at, true), 1);
      assert.equal(normal.sample(2, at, true), 1);
      assert.equal(normal.sample(4, at, false), 0);
      // Four millimetres from centre, inside the long radius but outside the short one.
      assert.equal(normal.sample(0, offset, false), 1);
      assert.equal(turned.sample(0, offset, false), 0);
    }
    assert.deepEqual(findings, []);
  }
  // A triangle on the same owner 10 cm away from a 12 mm x 4 mm non-repeating stroke is rejected by its AABB.
  const base = surface();
  const extended: IHumanSkinPattern.ISurface = {
    ...base,
    positions: [...Array.from(base.positions), 0.1, 0.1, 0, 0.11, 0.1, 0, 0.1, 0.11, 0],
    normals: [...Array.from(base.normals), 0, 0, 1, 0, 0, 1, 0, 0, 1],
    coordinates: [...Array.from(base.coordinates), 0, 0.5, 0, 0, 0.5, 0.1, 0, 0.6, 0],
    indices: [...Array.from(base.indices), 12, 13, 14],
    closed: new Uint8Array(7),
    filterRadiusMm: new Float64Array(7),
  };
  const findings: IHumanAppearanceFinding[] = [];
  const pattern = prepareHumanSkinPattern(extended, findings)(stroke, "far")!;
  assert.equal(pattern.includes(0), true);
  assert.equal(pattern.includes(6), false);
  assert.deepEqual(findings, []);
});

test("skin paint blends in linear light and keeps colour and relief keys independent", () => {
  const skin = surface();
  const findings: IHumanAppearanceFinding[] = [];
  const draw = (patterns: IAutoMovieHumanSkinPaint.IPattern[]) => prepareHumanSkinPaint({
    base: { r: 0, g: 1, b: 0, a: 1, hex: "#00ff00" },
    undertone: { r: 0, g: 0, b: 1, a: 0.25, hex: null },
    patterns,
  }, skin, { base: [1, 0, 0], factors: new Float32Array(36).fill(1) }, new Uint8Array(6), findings);
  const blue = { ...stroke, color: { ...stroke.color!, r: 0, b: 1 }, reliefMm: -0.5 };
  const a = draw([stroke, blue]);
  const original: [number, number, number] = [1, 0.5, 1];
  const centre: [number, number, number] = [0.5, 0, 0.5];
  a.ink!.apply(0, centre, original);
  // (0,.75,.25) times the natural mark (1,.5,1), then half red and half blue.
  assert.deepEqual(original, [0.25, 0.09375, 0.5625]);
  assert.equal(a.relief!.height(0, centre), 0.0005);
  const opposite: [number, number, number] = [1, 1, 1];
  a.ink!.apply(4, centre, opposite);
  assert.deepEqual(opposite, [0, 0.75, 0.25]);
  assert.equal(a.relief!.height(4, centre), 0);
  const b = draw([stroke, { ...blue, reliefMm: 1 }]);
  const c = draw([stroke, { ...blue, color: stroke.color }]);
  assert.equal(a.ink!.token, b.ink!.token);
  assert.notEqual(a.relief!.token, b.relief!.token);
  assert.notEqual(a.ink!.token, c.ink!.token);
  assert.equal(a.relief!.token, c.relief!.token);
  assert.deepEqual(findings, []);
});

test("skin paint repeats by signed cell address and reports missing and collapsed charts", () => {
  const findings: IHumanAppearanceFinding[] = [];
  const skin = surface();
  const project = prepareHumanSkinPattern(skin, findings);
  const cells = (seed: number) => {
    const pattern = project({ ...stroke, widthMm: 1, heightMm: 1, repeat: { seed, density: 0.5 } }, "row")!;
    return Array.from({ length: 19 }, (_, i) => {
      const x = (i + 1) / 20;
      return x >= 0.5
        ? pattern.sample(0, [1 - x, x - 0.5, 0.5], false)
        : pattern.sample(1, [0.5, x, 0.5 - x], false);
    });
  };
  const first = cells(713);
  assert.ok(first.includes(0) && first.includes(1));
  assert.notDeepEqual(first, cells(714));
  assert.deepEqual(first, cells(713));
  assert.equal(project({ ...stroke, at: { ...stroke.at, owner: "absent" } }, "row"), null);
  assert.equal(project({ ...stroke, widthMm: -2 }, "row"), null);
  const collapsed = prepareHumanSkinPattern({ ...skin, coordinates: new Float64Array(36) }, findings);
  assert.equal(collapsed(stroke, "flat"), null);
  assert.deepEqual(findings.map(({ path }) => path), ["row.at.owner", "row.widthMm", "flat.at"]);
  const invalid = { ...stroke, at: { ...stroke.at, owner: "absent" }, widthMm: 0, heightMm: -1 };
  assert.equal(project(invalid, "bad"), null);
  assert.deepEqual(findings.slice(3).map(({ path }) => path), ["bad.at.owner", "bad.widthMm", "bad.heightMm"]);
});
