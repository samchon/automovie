import type { IAutoMovieEnvironment, IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionNaming } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { horseMotion } from "../test/staged/horseMotion";
import { postMotion } from "../test/staged/postMotion";
import { findCarrierLink } from "./findCarrierLink";

function placement(path: readonly [string, ...string[]]): IAutoMovieEnvironment.IPlacement {
  return {
    id: path.join("/"), entryId: path[0], path, iterations: [], model: null, bounds: null,
    anchored: false, anchoredParts: [],
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** A post, whose arm turns, and a horse stand for the placements that `placed` gives them. */
function scene(
  placed: Readonly<Record<string, readonly [string, ...string[]]>>,
): Parameters<typeof findCarrierLink>[0] {
  const post: IAutoMovieStagedMotion = postMotion({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
  const motion: IAutoMovieStagedMotion = {
    ...post,
    bodies: [...horseMotion([0, 0, 0, 0]).bodies, ...post.bodies],
  };
  const names = AutoMovieKinematicsMotionNaming.index({ motion });
  assert.ok(names.success);
  return {
    motion,
    names: names.value,
    placed: new Map(Object.entries(placed).map(([body, path]) => [body, placement(path)])),
  };
}

describe("findCarrierLink", (): void => {
  test("finds the link of the site or joint that holds the seat, else the root", (): void => {
    const yard = scene({ post: ["yard", "crane"], horse: ["yard", "stall"] });
    const crane: readonly string[] = ["yard", "crane"];
    for (const [place, link] of [
      // A site of the arm and one of the post itself.
      ["flag", "arm"], ["top", "post"],
      // A joint is the link of its own id.
      ["arm", "arm"],
      // The rig knows no such port, and the pose of the seat falls back to the root too.
      ["hook", "post"],
    ] as const)
      assert.deepEqual(findCarrierLink(yard, crane, { id: place }), { body: "post", link }, place);
    assert.deepEqual(findCarrierLink(yard, crane, null), { body: "post", link: "post" });
    assert.deepEqual(findCarrierLink(yard, ["yard", "stall"], { id: "foreLeftHoof" }), {
      body: "horse",
      link: "foreLeft",
    });
  });

  test("finds nothing for a placement without a body or with two", (): void => {
    const empty = scene({ post: ["yard", "crane"] });
    for (const path of [["yard"], ["yard", "stall"], ["yard/crane"], ["yard", "crane", "flag"]])
      assert.equal(findCarrierLink(empty, path, { id: "flag" }), null, path.join(" > "));
    // Either body could carry the seat at some second of the shot.
    const shared = scene({ post: ["yard", "crane"], horse: ["yard", "crane"] });
    assert.equal(findCarrierLink(shared, ["yard", "crane"], { id: "flag" }), null);
    assert.equal(findCarrierLink(shared, ["yard", "crane"], null), null);
    // The staging does not know the body that the placement names.
    assert.equal(findCarrierLink(scene({ ghost: ["yard", "crane"] }), ["yard", "crane"], null), null);
  });
});
