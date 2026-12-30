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

test("a shelf override restores its load without filling the empty desk slot", () => {
  const block = plainBox([1, 0.5, 1]);
  const input: AutoMovieEnvironmentRoom.IPlan = {
    room: { type: "size", width: 8, depth: 6 },
    slots: {
      lamp: {
        model: plainBox([0.25, 0.25, 0.25]),
        relation: { type: "on", piece: "shelf", site: "top" },
      },
      shelf: { model: block, relation: { type: "beside", piece: "desk", side: "left" } },
      desk: { optional: true, relation: { type: "at", at: { x: 0, z: 0 } } },
      spare: { model: block, relation: { type: "at", at: { x: -2, z: 0 } } },
    },
  };
  const plan = AutoMovieEnvironmentRoom.plannedRoom(input);
  const read = (owner: AutoMovieCompiler, elevation?: number, edit = false) => {
    const overrides = elevation === undefined ? undefined : {
      shelf: { type: "at" as const, at: { x: 2, z: 1 }, elevation },
    };
    const content = edit ? { ...plan, overrides }
      : AutoMovieEnvironmentRoom.plannedRoom({ ...input, overrides });
    assert.deepEqual(content.absent, ["desk"]);
    assert.deepEqual(content.overrides, overrides);
    assert.equal(content.overrides?.shelf?.elevation, elevation);
    assert.deepEqual(content.pieces?.map(({ id }) => id), ["lamp", "shelf", "spare"]);
    const result = owner.environment.compile({
      type: "environment", id: "floor", entries: [{ type: "place", id: "room", content }],
    });
    if (elevation === -1) {
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ kind, path, reason }) => [kind, path, reason]), [
        ["placement", "$.entries.room.content.overrides.shelf.elevation", "Negative elevation"],
      ]);
    } else assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.deepEqual(result.warnings ?? [], []);
    assert.ok(result.value);
    const display = owner.environment.display(result.value);
    assert.ok(display.success);
    const placed = result.value.placements;
    assert.deepEqual(display.value.map(({ placement }) => placement), placed.map(({ id }) => id));
    return placed.map(({ path, frame, bounds }) => ({ path, frame, bounds }));
  };
  using owner = new AutoMovieCompiler();
  const first = read(owner);
  assert.deepEqual(first.map(({ path }) => path), [["room", "spare"]]);
  const moved = read(owner, 0);
  assert.deepEqual(read(owner, 0, true), moved);
  assert.deepEqual(moved.map(({ path }) => path), [["room", "lamp"], ["room", "shelf"], ["room", "spare"]]);
  const [lamp, shelf, spare] = moved;
  assert.deepEqual(spare, first[0]);
  assert.deepEqual(shelf?.frame.position, { x: 2, y: 0.25, z: 1 });
  assert.deepEqual(lamp?.frame.position, { x: 2, y: 0.625, z: 1 });
  assert.equal(lamp?.bounds?.min.y, shelf?.bounds?.max.y);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, 0), moved);
  using invalid = new AutoMovieCompiler();
  assert.deepEqual(read(owner, -1), moved);
  assert.deepEqual(read(invalid, -1), moved);
  assert.deepEqual(read(owner), first);
  assert.deepEqual(read(owner, 0), moved);
});
