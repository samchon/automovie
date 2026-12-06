import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { gap } from "./gap";

const identity = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const sphere = (id: string, x: number, radius: number): IAutoMoviePhysicalShape => ({
  kind: "sphere",
  id,
  material: "skin",
  transform: { ...identity, position: { x, y: 0, z: 0 } },
  radius,
});

test("takes the least signed distance over the hand's placed shapes", () => {
  const box: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "box",
    material: "wood",
    transform: identity,
    halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
  };
  // Spheres of 1 cm at x = 0.1 and 0.07 stand 4 cm and 1 cm off the box's face.
  const segment = {
    pose: identity,
    shapes: [sphere("far", 0.1, 0.01), sphere("near", 0.07, 0.01)],
  } as never;
  assert.ok(Math.abs(gap(segment, identity, box) - 0.01) < 1e-12);
  // Moved into the box, the deepest shape's penetration is negative.
  assert.ok(gap(segment, { ...identity, position: { x: 0.03, y: 0, z: 0 } }, box) < 0);
});
