import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { behindHead } from "./behindHead";

test("flat fingertips meet at the midline on the rear face of a displaced head hull", () => {
  const points: IAutoMovieVector3[] = [];
  for (const x of [-0.1, 0.1]) for (const y of [-0.1, 0.1]) for (const z of [-0.1, 0.1])
    points.push({ x, y, z });
  const transform: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0.1, z: 0.025 }, rotation: Q.identity(),
  };
  const rig: IRig = {
    parents: new Map(), sites: new Map(), measures: new Map([["hand", 0.18], ["handBreadth", 0.08]]),
    geometry: { joints: [], segments: [{ bone: "head", shapes: [{
      id: "skull", material: "", kind: "hull", transform, points,
    }] }] },
  };
  const palm: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0.08 }, rotation: Q.identity() };
  for (const side of ["left", "right"] as const) {
    const frame = behindHead(rig, side, palm);
    assert.ok(frame);
    const tip = Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 0.1 });
    // Allow accumulated roundoff from a plane alignment and quaternion rotation.
    assert.ok(nclose(frame.position.z, -0.075, 16 * Number.EPSILON));
    assert.ok(nclose(tip.z, 0, 16 * Number.EPSILON) && tip.y > 0);
    assert.ok(nclose(frame.position.x + tip.x, 0, 16 * Number.EPSILON));
    assert.equal(behindHead({ ...rig, geometry: undefined }, side, palm), undefined);
  }
});
