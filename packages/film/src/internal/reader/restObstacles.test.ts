import type {
  IAutoMovieEnvironment, IAutoMovieEnvironmentCollisionShape, IAutoMovieMotionPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { candidates } from "./candidates";
import { placedSubjects } from "./placedSubjects";
import { restObstacles } from "./restObstacles";

test("replaces only the controlled occurrence and excludes a carrier only among live shapes", (): void => {
  const position = { x: 0, y: 0, z: 0 };
  const frame = { position, rotation: { ...position, w: 1 } };
  const source: IAutoMovieMotionPlacement = { type: "placement", path: ["set/row", "chair"], iterations: [1] };
  const selected: IAutoMovieEnvironment.IPlacement = {
    id: "second", entryId: "set/row", path: source.path, iterations: source.iterations,
    frame, model: null, formKey: "chair", bounds: null, anchored: false, anchoredParts: [],
  };
  const placements: IAutoMovieEnvironment.IPlacement[] = [
    { ...selected, id: "first", iterations: [0] },
    { ...selected, id: "nested", path: ["set", "row", "chair"] },
    selected,
  ];
  const placed: ReturnType<typeof placedSubjects> = placedSubjects(placements, [
    { id: "actor", placement: source }, { id: "friend", placement: null },
  ]);
  assert.deepEqual([...placed], [["actor", selected]]);
  function shape(id: string, entryId: string, anchored: boolean): IAutoMovieEnvironmentCollisionShape {
    return { id, entryId, partId: "seat", frame, anchored, material: null,
      bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
      geometry: { kind: "sphere", radius: 1 } };
  }
  const rest: ReturnType<typeof restObstacles> = restObstacles({
    key: "set",
    anchored: [shape("wall", "actor", true)],
    movable: [shape("other", "first", false), shape("old", "second", false)],
  }, placed);
  const active: IAutoMovieEnvironmentCollisionShape[] = [shape("now", "actor", false), shape("prop", "friend", false)];
  assert.deepEqual(candidates(rest, position, position, 1, active, "actor").map((item) => item.id),
    ["wall", "other", "prop"]);
  assert.deepEqual(candidates(rest, position, position, 1, active).map((item) => item.id),
    ["wall", "other", "now", "prop"]);
});
