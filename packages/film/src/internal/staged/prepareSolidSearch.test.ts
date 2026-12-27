import type { IAutoMovieResolvedRig, IAutoMovieRigSolid } from "@automovie/interface";
import type { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSolidSearch } from "./prepareSolidSearch";

test("the touches of a play prepare the solids of a rig once and each find their own", (): void => {
  const ball = (id: string, x: number): IAutoMovieRigSolid => ({
    kind: "sphere", id, material: id, radius: 0.1,
    transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  let prepared: number = 0;
  const rig = {
    rig: { links: [{ id: "bar", solids: [ball("left", -1), ball("right", 1)] }] },
    get links() {
      ++prepared;
      return [{ id: "bar" }];
    },
  } as unknown as IAutoMovieResolvedRig;
  const search: AutoMovieKinematicsStagedSampling.SolidSearch = prepareSolidSearch();
  const still = { frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1) };
  // Half a turn about the vertical changes the two sides.
  const turned = { frames: Float64Array.of(0, 0, 0, 0, 1, 0, 0) };
  const near = { x: 0.8, y: 0, z: 0 };
  assert.equal(search(rig)(still, near)?.solid.id, "right");
  assert.equal(search(rig)(turned, near)?.solid.id, "left");
  assert.equal(search(rig)(turned, { x: -0.8, y: 0, z: 0 })?.solid.id, "right");
  assert.equal(search(rig)(turned, near), search(rig)(turned, near));
  assert.equal(prepared, 1);
});
