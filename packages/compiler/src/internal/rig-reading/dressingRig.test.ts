import type { IAutoMovieModelProducts } from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

describe("AutoMovieKinematicsRigMaking.dressing — pure-animator exclusion", (): void => {
  test("returns a pure kinematic root rig for empty layers and rejects cloth-sheet physics layers with unsupported", (): void => {
    const empty = AutoMovieKinematicsRigMaking.dressing("tube", []);
    assert.equal(empty.success, true);
    assert.equal(empty.value.links[0]?.mass, null);

    const layer = { id: "tube" } as unknown as IAutoMovieModelProducts.ILayer;
    const rejected = AutoMovieKinematicsRigMaking.dressing("tube", [layer]);
    assert.equal(rejected.success, false);
    assert.ok(rejected.errors.some(({ kind }) => kind === "unsupported"));
  });
});
