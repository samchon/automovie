import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftMeshGroup } from "./humanLoftMeshGroup";

describe("humanLoftMeshGroup", () => {
  test("opens a range at the current index count, continues the same name and drops an empty range", () => {
    const context: IAutoMovieHumanLoftMesh.IContext = { positions: [], indices: [], groups: [] };
    humanLoftMeshGroup(context, "a");
    context.indices.push(0, 1, 2);
    humanLoftMeshGroup(context, "a");
    assert.deepEqual(context.groups, [{ name: "a", start: 0 }]);
    humanLoftMeshGroup(context, "b");
    // "b" holds no triangle yet, so "c" replaces it.
    humanLoftMeshGroup(context, "c");
    context.indices.push(3, 4, 5);
    assert.deepEqual(context.groups, [
      { name: "a", start: 0 },
      { name: "c", start: 3 },
    ]);
    // Returning to an earlier name opens a new range.
    humanLoftMeshGroup(context, "a");
    assert.deepEqual(context.groups.at(-1), { name: "a", start: 6 });
  });

  test("keeps one range when an empty range is replaced by its predecessor's name", () => {
    const context: IAutoMovieHumanLoftMesh.IContext = { positions: [], indices: [0, 1, 2], groups: [{ name: "a", start: 0 }] };
    humanLoftMeshGroup(context, "b");
    humanLoftMeshGroup(context, "a");
    assert.deepEqual(context.groups, [{ name: "a", start: 0 }]);
  });
});
