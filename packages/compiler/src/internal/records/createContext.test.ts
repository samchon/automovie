import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DECLARATION_KINDS } from "../session/DECLARATION_KINDS";
import { box } from "../test/box";
import type { IFrame } from "./IFrame";
import type { IPlace } from "./IPlace";
import type { IRequest } from "./IRequest";
import { createContext } from "./createContext";
import { createStore } from "./createStore";
import type { IForest } from "./inputs/IForest";
import { emptyForest } from "./inputs/emptyForest";
import { stage } from "./inputs/stage";

test("only a computation that is kept writes down what it reads", (): void => {
  const staged: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [box()], 2);
  assert.ok(staged.success);
  const forest: IForest = staged.value;
  const request: IRequest = {
    store: createStore({}), number: 1, base: forest, bases: new Set([forest]), running: new Map(),
    aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
  };
  const place: IPlace = { entry: "", view: "0::", base: forest, forest, chain: [], owner: undefined };
  function project(edges: IFrame["edges"]): void {
    const context: IAutoMovieCompilerQueryContext =
      createContext(request, {
        ...place,
        start: place,
        inner: [],
        inputScope: `${String(forest.stamp).length}:${forest.stamp}`,
        requestUse: { used: false },
        edges,
        called: new Map(),
        inputs: new Map(),
        lent: new Set(),
      });
    request.context = context;
    assert.deepEqual(context.index("model").map((item) => item.id), ["box"]);
    const parts = context.member("model", "box")!.child("parts")!;
    assert.deepEqual(parts.named("shape")!.value, box().parts[0]);
    assert.equal(parts.named("missing"), undefined);
  }
  project(null);
  const edges: NonNullable<IFrame["edges"]> = [];
  project(edges);
  assert.deepEqual(edges.map((edge) => edge.type === "input" && [edge.mode, edge.path, edge.digest === undefined]), [
    ["index", [], false],
    ["presence", [], false],
    ["presence", ["parts"], false],
    ["value", ["parts", { id: "shape" }], false],
    ["presence", ["parts", { id: "missing" }], true],
  ]);
});
