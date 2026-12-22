import assert from "node:assert/strict";
import { test } from "vitest";

import { floorFigure } from "../test/floor-descent/floorFigure";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLieOn } from "./prepareLieOn";

test("a transfer without the seat it leaves is refused by name", () => {
  const part: Extract<IHumanAction.Part, { type: "lieOn" }> = { type: "lieOn", props: { prop: "bed", edge: "rightSide", start: "start", times: ["side", "back"] } };
  const result = prepareLieOn({ parts: [part], row: {
    action: "lie", performer: "a", program: "lie", occurrence: { root: "lie", path: [], iterations: [] }, role: null, overlay: null,
    entry: 0, interval: { start: 0, end: 3 }, entryBase: "seated", exitBase: "lying", defaults: [], variations: [], requested: undefined,
    events: [], decisive: null, instants: ["start", "side", "back"].map((name, filmSecond) => ({ name, filmSecond })),
  } }, part, floorFigure(), undefined);
  assert.equal(result.success, false);
});
