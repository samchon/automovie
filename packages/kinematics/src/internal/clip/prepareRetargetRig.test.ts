import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRetargetRig } from "./IRetargetRig";
import { prepareRetargetRig } from "./prepareRetargetRig";

test("unordered rest bones use the floor below zero to measure hip height", () => {
  const skeleton: IAutoMovieSkeleton = { id: "source", bones: [
    { bone: "leftFoot", parent: "hips", constraint: null,
      rest: { ...Transform.identity(), translation: { x: 0, y: -2, z: 0 } } },
    { bone: "hips", parent: null, constraint: null,
      rest: { ...Transform.identity(), translation: { x: 0, y: 1, z: 0 } } },
  ] };
  const rig: IRetargetRig | null = prepareRetargetRig(skeleton);
  assert.ok(rig && nclose(rig.hips, 2, 0) && nclose(rig.floor, -1, 0));
  const root: ReturnType<typeof Transform.identity> = Transform.identity();
  root.translation.y = 2;
  assert.ok(nclose(rig.frames({ root, skeleton: "source", joints: [] }).get("leftFoot")!.position.y, 1, 0));
  skeleton.bones[1]!.parent = "leftFoot";
  assert.equal(prepareRetargetRig(skeleton), null);
});
