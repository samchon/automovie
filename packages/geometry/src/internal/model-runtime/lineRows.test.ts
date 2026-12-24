import { nclose } from "@automovie/config";
import type { IAutoMovieModelLine } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelRecord } from "./IModelRecord";
import { modelReader } from "./modelReader";

/** A hook on a rope between a fixed end and a winch, 5 m up, over a sheave of 0.1 m. */
function hoist(line: Partial<IAutoMovieModelLine> = {}): IModelRecord {
  return assembleTestModel({
    id: "hoist", name: "hoist", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} },
    parts: [
      { id: "hook", shape: { type: "box", width: 0.1, depth: 0.1, height: 0.1 } },
      { id: "winch", shape: { type: "box", width: 0.1, depth: 0.1, height: 0.1 } },
    ],
    connections: [
      { child: { part: "hook" }, parent: { part: null, offset: { y: 1 } } },
      { child: { part: "winch" }, parent: { part: null, offset: { x: 0.1, y: 5 } } },
    ],
    joints: [
      { id: "take", kind: "slider", at: { part: null, turn: { z: 90 } }, carries: ["winch"], travel: 2 },
      { id: "lift", kind: "slider", at: { part: null, turn: { z: 90 } }, carries: ["hook"],
        follows: { type: "line", id: "take", line: "rope" } },
    ],
    sites: [], physics: null, entity: { effectors: [] }, materials: [], images: [], fragments: [],
    lines: [{
      id: "rope", from: { part: null, offset: { x: -0.1, y: 5 } }, to: { part: "winch" }, radius: 0.005,
      through: [{ at: { part: "hook" }, round: { radius: 0.1, axis: { x: 0, y: 0, z: 1 }, side: { x: 0, y: -1, z: 0 } } }],
      ...line,
    }],
  });
}

test("a hook that hangs from two parts of a rope moves half as far as the rope is taken in", (): void => {
  const record: IModelRecord = hoist();
  const follows = record.model.affordances.find(({ id }) => id === "lift")!.follows;
  assert.ok(follows?.type === "table");
  const reader = modelReader(record, { tables: ["span", "state"], sites: [] });
  const rest: number = 8 + 0.1 * Math.PI;
  for (const taken of [0, 0.5, 1.3, 2]) {
    const [span, state] = reader.batch([
      { type: "span", line: "rope", state: { take: [taken] } }, { type: "state", state: { take: [taken] } },
    ]);
    assert.ok(span.success && state.success);
    assert.ok(nclose(span.value.span.length, rest, 0.005), `${span.value.span.length}`);
    assert.ok(nclose(state.value.state.lift![0]!, taken / 2, 0.005), `${state.value.state.lift![0]}`);
  }
});
