import type { IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { digestTestContent } from "../test/model/digestTestContent";
import { assembleModel } from "./assembleModel";
import { modelReader } from "./modelReader";

/** Lay a part `off` metres above the upper face of a tilted board and read their gap; null when refused. */
function laid(shape: IAutoMovieModelShape, off: number): number | null {
  const record = assembleModel({
    id: "stack", family: "box", name: "stack", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [
      { id: "board", shape: { type: "box", width: 0.9, height: 0.3, depth: 0.7 } },
      { id: "load", shape },
    ],
    connections: [
      { parent: { part: null, offset: { x: 1.3, y: 0.7 }, turn: { x: 20, z: 33 } }, child: { part: "board" } },
      { parent: { part: "board", align: { y: "max" }, offset: { x: 0.03, y: off } }, child: { part: "load", align: { y: "min" } } },
    ],
    sites: [], joints: [], materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 12, material: "wood" },
  }, (form: IAutoMovieModelShape, physical: boolean): readonly IModelForm[] => {
    const result: ReturnType<typeof modelForms> = modelForms({ shape: form, physical });
    assert.ok(result.success);
    return result.value;
  }, digestTestContent);
  const read = modelReader(record, { tables: ["gap"], sites: [] })
    .read({ type: "gap", state: {}, from: ["load"], to: ["board"] });
  return read.success ? read.value.metres : null;
}

const LOADS: readonly IAutoMovieModelShape[] = [
  { type: "box", width: 0.2, height: 0.1, depth: 0.3 },
  { type: "sphere", radius: 0.08 },
];

describe("modelGap", () => {
  it("reads zero where a part is laid on a tilted face, though both are rounded", () => {
    for (const shape of LOADS) assert.equal(laid(shape, 0), 0);
  });

  it("reads zero where a part enters the face", () => {
    for (const shape of LOADS) assert.equal(laid(shape, -0.01), 0);
  });

  it("reads the distance of a part that stands off the face", () => {
    for (const shape of LOADS) {
      const metres: number | null = laid(shape, 0.001);
      assert.ok(metres !== null && Math.abs(metres - 0.001) < 1e-9, `${metres}`);
    }
  });

  it("does not call a separation contact that the coordinates still resolve", () => {
    // A hundredth of a nanometre is far above the rounding of these
    // coordinates, and below the gap at which the search of two faces stops.
    assert.equal(laid(LOADS[0]!, 1e-11), null);
  });
});
