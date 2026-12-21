import assert from "node:assert/strict";
import { test } from "vitest";

import { emptyForest, stage } from "../inputs";
import { box } from "../test/box";
import type { IFrame } from "./IFrame";
import type { IRequest } from "./IRequest";
import { createContext } from "./createContext";
import { createStore } from "./createStore";

test("only a saved query needs dependencies for the input it projects", () => {
  const staged = stage(emptyForest(), [box()]);
  assert.ok(staged.success);
  const request: IRequest = {
    store: createStore({}), forest: staged.value, entry: "", namespace: "",
    stack: new Map(), transient: new Set(), admitted: [],
  };
  function project(): number {
    const frame: IFrame = { reads: [], durability: 2, changed: 0, untracked: false };
    const context = createContext(request, frame);
    request.context = context;
    assert.deepEqual(context.index("model").map((item) => item.id), ["box"]);
    const parts = context.member("model", "box")!.child("parts")!;
    assert.deepEqual(parts.named("shape")!.value, box().parts[0]);
    assert.equal(parts.named("missing"), undefined);
    return frame.reads.length;
  }
  assert.equal(project(), 0);
  request.stack.set("key", "model");
  assert.equal(project(), 5);
});
