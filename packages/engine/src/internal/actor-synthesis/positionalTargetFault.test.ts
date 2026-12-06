import type { IAutoMovieActionTarget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { positionalTargetFault } from "./positionalTargetFault";

describe("positionalTargetFault", (): void => {
  test("names the unplaced node, never its legal kind", (): void => {
    assert.equal(positionalTargetFault({ kind: "node", node: "chair" } as IAutoMovieActionTarget), '"chair" is not placed in the staged scene');
  });

  test("names the bone and its node", (): void => {
    assert.equal(
      positionalTargetFault({ kind: "bone", node: "ada", bone: "head" } as IAutoMovieActionTarget),
      'bone "head" on "ada" does not resolve from a rigged staged actor',
    );
  });

  test("lists group members, or says the group names none", (): void => {
    assert.equal(
      positionalTargetFault({ kind: "group", nodes: ["a", "b"], formations: ["f"] } as IAutoMovieActionTarget),
      'one or more group members are not placed in the staged scene: "a", "b", formation "f"',
    );
    assert.equal(positionalTargetFault({ kind: "group", nodes: [] } as unknown as IAutoMovieActionTarget), "its group names no members");
  });

  test("a point lacks coordinates and a relative kind names no place", (): void => {
    assert.equal(positionalTargetFault({ kind: "point" } as IAutoMovieActionTarget), "a point target must carry x/y/z coordinates");
    assert.equal(
      positionalTargetFault({ kind: "direction" } as IAutoMovieActionTarget),
      'a target of kind "direction" is relative (a heading or a frame edge), so it names no place',
    );
  });
});
