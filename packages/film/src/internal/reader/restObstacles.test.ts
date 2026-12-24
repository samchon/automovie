import type { IAutoMovieEnvironment, IAutoMovieEnvironmentCollisionShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { candidates } from "./candidates";
import { placementMatches } from "./placementMatches";
import { restObstacles } from "./restObstacles";

test("leaves out only the parts of the placement that a body replaces", (): void => {
  const position = { x: 0, y: 0, z: 0 };
  const frame = { position, rotation: { ...position, w: 1 } };
  const source = { path: ["set/row", "chair"], iterations: [1] } as const;
  const selected: IAutoMovieEnvironment.IPlacement = {
    id: "second", entryId: "set/row", path: source.path, iterations: source.iterations,
    frame, model: null, formKey: "chair", bounds: null, anchored: false, anchoredParts: [],
  };
  const placements: IAutoMovieEnvironment.IPlacement[] = [
    { ...selected, id: "first", iterations: [0] },
    { ...selected, id: "nested", path: ["set", "row", "chair"] },
    selected,
  ];
  assert.deepEqual(placements.filter((item) => placementMatches(item, source)), [selected]);
  function shape(id: string, entryId: string, anchored: boolean): IAutoMovieEnvironmentCollisionShape {
    return { id, entryId, partId: "seat", frame, anchored, material: null,
      bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
      geometry: { kind: "sphere", radius: 1 } };
  }
  const rest: ReturnType<typeof restObstacles> = restObstacles({
    key: "set",
    anchored: [shape("wall", "actor", true)],
    movable: [shape("other", "first", false), shape("old", "second", false)],
  }, new Map([["actor", selected]]));
  assert.deepEqual(candidates(rest, position, position, 1).map((item) => item.id), ["wall", "other"]);
  const far = { x: 3, y: 0, z: 0 };
  assert.deepEqual(candidates(rest, far, far, 1), []);
});
