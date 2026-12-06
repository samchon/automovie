import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingFeature, IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingPartDemand } from "./drawingPartDemand";

const ENVIRONMENT = {
  elements: [
    { id: "door-1", model: "door" },
    { id: "wall-1", model: "wall" },
    { id: "slab-1", model: "slab" },
    { id: "void-1", model: null },
    { id: "door-1", model: "wall" },
  ],
} as unknown as IAutoMovieBuiltEnvironment;
const model = (id: string): IAutoMovieModel => ({ id }) as IAutoMovieModel;
const part = (id: string): IAutoMovieModelPart => ({ id }) as IAutoMovieModelPart;
const feature = (fields: object): IAutoMovieDrawingFeature => fields as IAutoMovieDrawingFeature;

void test("demands every part of a whole element's model and of a part-less feature", (): void => {
  const demand = drawingPartDemand(ENVIRONMENT, ["door-1"], [feature({ kind: "edge", element: "slab-1", part: null })]);
  assert.equal(demand(model("door"), part("leaf")), true);
  assert.equal(demand(model("slab"), part("top")), true);
  assert.equal(demand(model("wall"), part("core")), false);
});

void test("demands only the named part of a part feature and ignores axes and modelless elements", (): void => {
  const demand = drawingPartDemand(ENVIRONMENT, [], [
    feature({ kind: "edge", element: "wall-1", part: "core" }),
    feature({ kind: "axis", element: "slab-1", part: null }),
    feature({ kind: "edge", element: "void-1", part: null }),
  ]);
  assert.equal(demand(model("wall"), part("core")), true);
  assert.equal(demand(model("wall"), part("skin")), false);
  assert.equal(demand(model("slab"), part("top")), false);
});
