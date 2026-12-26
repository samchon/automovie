import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieModelShapePattern } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelInput } from "../model-runtime/IModelInput";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelForm } from "./IModelForm";
import { netForm } from "./netForm";

const WIDTH: number = 0.02;
const DEPTH: number = 0.01;

/** Upright strings over a panel of 3 by 2 metres from the origin, and level ones where asked. */
function strung(upright: number, level: number, apart: number): IAutoMovieModelShapePattern.IStrings {
  return {
    type: "strings", width: WIDTH, depth: DEPTH,
    panel: { outline: [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 2 }, { x: 0, y: 2 }] },
    families: [
      { along: { x: 0, y: 1 }, gaps: upright + 1, offset: apart / 2 },
      ...(level ? [{ along: { x: 1, y: 0 }, gaps: level + 1, offset: -apart / 2 }] : []),
    ],
  };
}

function build(rule: IAutoMovieModelShapePattern.IStrings): IModelForm {
  return netForm(rule, assert.fail);
}

test("one string has the volume, the middle and the moments of a straight bar", (): void => {
  const { volume, centroid, unit, solid } = build(strung(1, 0, 0));
  assert.ok(nclose(volume, WIDTH * DEPTH * 2, 1e-15), `${volume}`);
  assert.ok(vclose(centroid, { x: 1.5, y: 1, z: 0 }, 1e-12), JSON.stringify(centroid));
  const expected: readonly number[] = [
    (WIDTH ** 2 + DEPTH ** 2) / 12, (DEPTH ** 2 + 2 ** 2) / 12, (WIDTH ** 2 + 2 ** 2) / 12,
  ];
  for (const [i, value] of [unit.x, unit.y, unit.z].sort((a, b) => a - b).entries())
    assert.ok(nclose(value, expected[i]!, 1e-12), `${value} of ${expected[i]}`);
  // What touches the net meets no bar of it.
  assert.equal(solid, undefined);
});

test("two families weigh the sum of their strings, whether they cross or pass each other", (): void => {
  // Two upright strings of 2 m and three level ones of 3 m.
  const summed: number = WIDTH * DEPTH * (2 * 2 + 3 * 3);
  for (const apart of [DEPTH, 0]) {
    const { volume, centroid } = build(strung(2, 3, apart));
    assert.ok(nclose(volume, summed, 1e-15), `${volume} at ${apart}`);
    assert.ok(vclose(centroid, { x: 1.5, y: 1, z: (4 - 9) / 13 * apart / 2 }, 1e-12), JSON.stringify(centroid));
  }
});

test("wires of a stated density take their share of the whole mass", (): void => {
  const steel: number = 7800;
  const wood: number = 600;
  const input: IModelInput = {
    id: "basket", family: "basket", name: "basket", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [
      { id: "post", density: wood, shape: { type: "box", width: 0.1, height: 2, depth: 0.1 } },
      { id: "wires", density: steel, shape: { type: "pattern", rule: strung(2, 3, DEPTH) } },
    ],
    connections: [], sites: [], joints: [], materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 40, material: "steel" },
  };
  const { model, unweighed } = assembleTestModel(input);
  assert.deepEqual(unweighed, []);
  const [post, wires] = [wood * 0.02, steel * WIDTH * DEPTH * 13] as const;
  assert.ok(nclose(model.masses.wires!, 40 * wires / (post + wires), 1e-12), `${model.masses.wires}`);
  assert.ok(nclose(model.properties!.mass, 40, 1e-12));
});
