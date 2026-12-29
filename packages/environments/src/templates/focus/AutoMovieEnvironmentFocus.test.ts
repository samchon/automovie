import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentFocus } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

test("keeps its relations in three places as the focus changes size", () => {
  using compiler = new AutoMovieCompiler();
  const keys = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
  for (const [name, radius, distance] of [
    ["tea", 0.6, 0.7], ["court", 0.9, 1], ["bridge", 1.2, 1.3],
  ] as const) {
    const focus: IAutoMoviePartLeaf = {
      type: "leaf", ports: {},
      element: {
        shape: { type: "sphere", radius },
        color: "#dbbc96", roughness: 0.5, weight: { type: "measured", kg: 40 },
      },
    };
    const made = compiler.environment.compile({
      id: name, type: "environment",
      entries: [{
        id: "room", type: "place",
        content: AutoMovieEnvironmentFocus.compose({
          room: { type: "size", width: 6, depth: 6 },
          focus: { id: "center", model: focus, relation: { type: "at", at: { x: 0, z: 0 } } },
          stations: {
            id: "seat", model: plainBox([0.1, 0.4, 0.1]), relation: { keys, gap: 0.1 },
          },
        }),
      }],
    });
    assert.ok(made.success, JSON.stringify(!made.success && made.errors));
    assert.equal(made.value.placements.length, 9);
    for (const key of keys) {
      const seat = made.value.placements.find(({ path }) => path.join("/") === "room/seat/" + key);
      assert.ok(seat, key);
      const { x, z } = seat.frame.position;
      assert.ok(nclose(Math.sqrt(x * x + z * z), distance, 0.0005));
      const q = seat.frame.rotation;
      assert.ok(nclose(2 * q.w * q.y * x + (1 - 2 * q.y * q.y) * z, -distance, 0.0005));
    }
  }
});
