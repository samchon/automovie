import assert from "node:assert/strict";

import { test } from "vitest";

import type { IHumanAction } from "./IHumanAction";
import { frameDemands } from "./frameDemands";

test("entry hoists select both prop ids only for demanded performers", () => {
  const actions: IHumanAction[] = ["a", "b"].map((performer) => ({
    row: {
      performer, action: "wave", program: "wave", occurrence: { root: "wave", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, decisive: null,
      requested: undefined, entryBase: null, exitBase: null, defaults: [], variations: [], events: [], instants: [],
    },
    parts: [{ type: "entered", props: { require: {
      hoist: { textile: performer + "/flag", staff: performer + "/pole" },
    } } }],
  }));
  const props: Set<string> = new Set();
  frameDemands(actions, new Set(["b"]), ["a", "b"], undefined, props);
  assert.deepEqual(props, new Set(["b/flag", "b/pole"]));
});
