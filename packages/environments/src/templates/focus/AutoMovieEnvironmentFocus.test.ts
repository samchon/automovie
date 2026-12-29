import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentFocus } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

test("places stations around a horizontal cylinder", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, dx: number, dy: number, y: number) => {
    const focus: IAutoMoviePartLeaf = {
      type: "leaf", ports: {},
      element: {
        shape: {
          type: "strut", radius: 0.2,
          from: { part: null, offset: { x: -dx, y: y - dy, z: 0 } },
          to: { part: null, offset: { x: dx, y: y + dy, z: 0 } },
        },
        color: "#dbbc96", roughness: 0.5, weight: { type: "measured", kg: 40 },
      },
    };
    const result = owner.environment.compile({
      type: "environment", id: "site",
      entries: [{ id: "room", type: "place", content: AutoMovieEnvironmentFocus.compose({
        room: { type: "size", width: 6, depth: 6 },
        focus: { id: "bar", model: focus, relation: { type: "at", at: { x: 0, z: 0 } } },
        stations: {
          id: "marker", model: plainBox([0.04, 0.4, 0.04]),
          relation: { keys: ["a", "b", "c", "d"], gap: 0.1, clearance: 0.06 },
        },
      }) }],
    });
    assert.ok(result.value);
    const markers = result.value.placements.filter(({ path }) => path[1] === "marker");
    assert.deepEqual(markers.map(({ path }) => path[2]), ["a", "b", "c", "d"]);
    return {
      frames: markers.map(({ frame }) => frame),
      errors: result.success ? [] : result.errors, warnings: result.warnings ?? [],
    };
  };
  const check = (x: number, y: number, height: number) => {
    using fresh = new AutoMovieCompiler();
    const answer = read(kept, x, y, height);
    assert.deepEqual(answer, read(fresh, x, y, height));
    assert.deepEqual(answer.errors, []);
    for (const { position, rotation: q } of answer.frames) {
      const nx = -2 * q.w * q.y;
      const nz = 2 * q.y * q.y - 1;
      // In the outward direction the flat end contributes the projected half
      // axis and the rim contributes the perpendicular part of the radius.
      const along = Math.abs(nx * x);
      const edge = along + 0.2 * Math.sqrt(Math.max(0, 1 - along * along));
      const gap = position.x * nx + position.z * nz - edge;
      assert.ok(nclose(gap, 0.1, 0.0005), JSON.stringify({ position, gap, x, y }));
    }
    return answer;
  };
  const upright = check(0, 1, 1);
  const horizontal = check(1, 0, 0.2);
  assert.ok(horizontal.frames.some(({ position }) => Math.abs(position.x) >= 1 - 1e-9));
  check(-1, 0, 0.2);
  check(0.8, 0.6, 0.76);
  assert.deepEqual(check(0, 1, 1), upright);
});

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
