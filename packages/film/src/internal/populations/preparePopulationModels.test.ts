import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import { filmFinding } from "../diagnostics/filmFinding";
import { measurePopulationModel } from "./measurePopulationModel";
import { preparePopulationModels } from "./preparePopulationModels";

type Selection = IAutoMovieCompilerSelection<IBinding.Subject>;

function box(width: number, height: number, depth: number): IAutoMovieModel {
  return {
    id: "box", name: null, origin: "generated", asset: null, body: null, materials: [],
    parts: [{
      id: "body", name: null, material: "skin", transform: null, attachedBone: null,
      geometry: { type: "primitive", shape: { type: "box", width, height, depth } },
    }],
  } as unknown as IAutoMovieModel;
}

const select = (id: string): Selection => ({ target: "model", id, scope: [] }) as unknown as Selection;

describe("measurePopulationModel", (): void => {
  test("reads the reach and the content of a model", (): void => {
    const read = measurePopulationModel({ key: "k", model: box(0.4, 0.6, 0.2) });
    assert.ok(Math.abs(read.radius - Math.sqrt(0.14)) <= 1e-12);
    assert.deepEqual(measurePopulationModel({ key: "other", model: box(0.4, 0.6, 0.2) }), read);
    assert.notEqual(measurePopulationModel({ key: "k", model: box(0.4, 0.6, 0.3) }).digest, read.digest);
  });

  test("gives a model without a surface no reach", (): void => {
    assert.equal(measurePopulationModel({ key: "k", model: { ...box(1, 1, 1), parts: [] } }).radius, 0);
  });
});

describe("preparePopulationModels", (): void => {
  test("draws and measures a publication once, and asks the compiler at each read", (): void => {
    const count = { compile: 0, product: 0, measure: 0 };
    const warning: IAutoMovieCompilerFinding = {
      ...filmFinding("model", "service", ["model"], null, "A model", "It has a seam.", "Close it."), severity: "warning",
    };
    const model = box(1, 2, 3);
    const read = preparePopulationModels(
      {
        model: {
          // Two declarations publish one content.
          compile: ({ id }: Selection) => {
            ++count.compile;
            return { success: true, value: id === "lost" ? null : { key: id === "chair" ? "seat" : "guest" }, warnings: [] };
          },
          product: () => {
            ++count.product;
            return { success: true, value: model, warnings: [warning] };
          },
        } as unknown as IAutoMovieCompilerRequest["model"],
      },
      () => {
        ++count.measure;
        return { success: true, value: { digest: "sha256:measured", radius: 7 } };
      },
    );
    const told: IAutoMovieCompilerFinding[] = [];
    const [walker, twin, again] = ["walker", "twin", "walker"].map((id) => read(select(id), (finding) => void told.push(finding)));
    assert.deepEqual(walker, { key: "guest", model, digest: "sha256:measured", radius: 7 });
    assert.equal(twin, walker);
    assert.equal(again, walker);
    assert.deepEqual(count, { compile: 3, product: 1, measure: 1 });
    // Each reader learns what the publication told.
    assert.deepEqual(told, [warning, warning, warning]);
    read(select("chair"), (): void => {});
    assert.deepEqual(count, { compile: 4, product: 2, measure: 2 });
    assert.equal(read(select("lost"), (): void => {}), null);
    assert.equal(count.product, 2);
  });

  test("has no model where the request can compile none", (): void => {
    assert.equal(preparePopulationModels({})(select("walker"), (): void => {}), null);
  });
});
