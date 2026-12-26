import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieModelElement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { modelForms } from "../model-form/modelForms";
import type { IModelInput } from "./IModelInput";
import { modelResult } from "./modelResult";
import { placeModel } from "./placeModel";

/** How many rays were cast. */
const CASTS: { count: number } = vi.hoisted(() => ({ count: 0 }));
vi.mock(import("./castModelAnchor"), async (load) => {
  const real = await load();
  return {
    castModelAnchor: (...values: Parameters<typeof real.castModelAnchor>): ReturnType<typeof real.castModelAnchor> => {
      ++CASTS.count;
      return real.castModelAnchor(...values);
    },
  };
});

const cube = (id: string): IAutoMovieModelElement => ({ id, shape: { type: "box", width: 2, height: 2, depth: 2 } });

function placed(input: Partial<IModelInput>): ReturnType<typeof placeModel> {
  CASTS.count = 0;
  const model: IModelInput = {
    id: "named", name: "named", family: "named", dimensions: {}, stands: false, physics: null,
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [], connections: [], sites: [], joints: [], lines: [], images: [], materials: [], fragments: [], ...input,
  };
  const result = modelResult("model.assembly", (issues) => placeModel(model, (shape, physical, index) =>
    issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues));
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
  return result.value;
}

/** A site where a ray from below comes out of the top of the trunk, one metre above its middle. */
const top: IModelInput["sites"][number] = {
  id: "top", at: { part: "trunk", cast: { from: { part: "trunk" }, toward: { x: 0, y: 1, z: 0 }, stop: "exit" } },
};

test("a site that many parts stand on is read once", (): void => {
  const names: readonly string[] = ["a", "b", "c", "d"];
  const model = placed({
    parts: [cube("trunk"), ...names.map(cube)],
    sites: [top],
    connections: names.map((part, i) => ({ parent: { part: null, contact: "top", offset: { x: 3 * i } }, child: { part } })),
  });
  assert.equal(CASTS.count, 1);
  names.forEach((part, i) =>
    assert.ok(vclose(model.anchor({ part }).translation, { x: 3 * i, y: 1, z: 0 }, 1e-12), part));
});

test("a site follows the unknown measure that places its part", (): void => {
  const model = placed({
    parts: [cube("trunk"), cube("load")],
    sites: [top],
    unknowns: [{ id: "rise", min: 0, max: 10 }],
    // The load stands on the site and its middle belongs at a height of 5, so the trunk rises by 4.
    equations: [{ type: "on", of: { part: "load" }, plane: { part: null, offset: { y: 5 } } }],
    connections: [
      { parent: { part: null, moves: [{ by: "rise", slide: { x: 0, y: 1, z: 0 } }] }, child: { part: "trunk" } },
      { parent: { part: null, contact: "top" }, child: { part: "load" } },
    ],
  });
  assert.ok(nclose(model.anchor({ part: "trunk" }).translation.y, 4, 1e-9));
  assert.ok(nclose(model.anchor({ part: null, contact: "top" }).translation.y, 5, 1e-9));
});

test("a site goes up with the group that a clearance lifts, though a member has read it before", (): void => {
  const model = placed({
    parts: [cube("floor"), cube("trunk"), { id: "rod", drawn: true, shape: {
      type: "path", radius: 0.1, points: [{ x: 0, y: 0, z: 0 }, { part: null, contact: "top" }],
    } }],
    sites: [top],
    connections: [
      { parent: { part: null }, child: { part: "trunk" },
        clear: { parts: ["floor"], gap: 0.5, toward: { x: 0, y: 1, z: 0 }, with: ["rod"] } },
      { parent: { part: "trunk" }, child: { part: "rod" } },
    ],
  });
  // Two metres between the middles of the boxes, and the gap.
  assert.ok(nclose(model.anchor({ part: "trunk" }).translation.y, 2.5, 1e-6));
  assert.ok(nclose(model.anchor({ part: null, contact: "top" }).translation.y, 3.5, 1e-6));
});
