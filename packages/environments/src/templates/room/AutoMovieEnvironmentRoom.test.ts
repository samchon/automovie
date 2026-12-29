import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentRoom } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

test("keeps supplied parts and omits only dependents of empty slots", () => {
  using compiler = new AutoMovieCompiler();
  const table = plainBox([1, 0.6, 1]);
  const lamp = plainBox([0.2, 0.3, 0.2]);
  assert.ok(compiler.parts.replace([{ type: "part-model", id: "lamp", root: { part: lamp } }]).success);
  const room = (filled: boolean, host: string) => AutoMovieEnvironmentRoom.plannedRoom({
    room: { type: "size", width: 8, depth: 6 },
    slots: {
      lamp: {
        model: { type: "reference", target: "part-model", id: "lamp" },
        relation: { type: "on", piece: "shelf", site: "top" },
      },
      shelf: {
        model: { part: table }, relation: { type: "beside", piece: host, side: "left", gap: 0.5 },
      },
      desk: {
        optional: true, model: filled ? table : undefined,
        relation: { type: "at", at: { x: 0, z: 0 } },
      },
      chair: { model: lamp, relation: { type: "at", at: { x: 2, z: 2 } } },
    },
  });
  const stand = (filled: boolean, host = "desk") => compiler.environment.compile({
    type: "environment", id: "office",
    entries: [{ type: "place", id: "set", content: room(filled, host) }],
  });
  const full = stand(true);
  assert.ok(full.success, JSON.stringify(!full.success && full.errors));
  const empty = stand(false);
  assert.ok(empty.success);
  assert.equal(full.value.placements.length, 4);
  assert.deepEqual(empty.value.placements.map(({ path }) => path), [["set", "chair"]]);
  assert.deepEqual(empty.value.placements[0]!.frame, full.value.placements.find(({ path }) => path[1] === "chair")!.frame);
  const invalid = stand(false, "unknown");
  assert.equal(invalid.success, false);
  assert.ok(invalid.errors.some(({ path }) => path.endsWith(".pieces.shelf.relation.piece")));
  assert.ok(invalid.value?.placements.some(({ path }) => path[1] === "chair"));
});
