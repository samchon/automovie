import assert from "node:assert/strict";

import { test } from "vitest";

import { goalFrames } from "../human-goals/goalFrames";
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

test("a shared target reads the first role's frame and dimensions even when the second acts first", () => {
  for (const kind of ["handshake", "highFive", "lowFive", "fistBump", "armWrestle"] as const) {
    const roles = [
      { name: "first", subject: "a", side: "right" },
      { name: "second", subject: "b", side: "right" },
    ] as const;
    const action: IHumanAction = {
      row: {
        performer: "b", action: "observe", program: "observe",
        occurrence: { root: "observe", path: [], iterations: [] },
        role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, decisive: null,
        requested: undefined, entryBase: null, exitBase: null, defaults: [], variations: [], events: [], instants: [],
      },
      parts: [{ type: "lookAt", props: {
        start: "start", end: "end", rise: 1, fall: 1,
        target: { type: "meeting", role: "second", meeting: kind === "armWrestle" ? {
          kind, roles, over: { x: 0, y: 0, z: 0 },
          surface: { prop: "table", point: "top" },
          elbows: {
            first: { prop: "padA", point: "support" },
            second: { prop: "padB", point: "support" },
          },
        } : {
          kind, roles,
          at: { type: "proportional", of: { type: "site", site: "sternum" },
            y: { shares: { stature: 0.1 } } },
        } },
      } }],
    };
    const selected = new Set(["b"]);
    const props = new Set<string>();
    const measures = frameDemands([action], selected, ["a", "b", "c"], undefined, props);
    assert.deepEqual(selected, new Set(["a", "b"]), kind);
    if (kind === "armWrestle") {
      assert.deepEqual(props, new Set(["table", "padA", "padB"]));
      assert.deepEqual(measures, new Map([
        ["a", new Set(["forearmRadius"])],
        ["b", new Set(["forearmRadius"])],
      ]));
      continue;
    }
    assert.deepEqual(measures, new Map([["a", new Set(["stature"])]]), kind);
    assert.deepEqual(goalFrames([action], "a").sites, ["sternum"], kind);
    assert.deepEqual(goalFrames([action], "b").sites, [], kind);
  }
});
