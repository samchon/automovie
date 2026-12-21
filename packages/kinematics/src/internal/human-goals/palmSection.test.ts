import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { palmSection } from "./palmSection";

test("flat fingertips meet at the midline on either face of a displaced head hull", () => {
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
    const target = { type: "place", name: "palmSection", side, bone: "head", region: "headBack", lateral: 0.5, face: "back" } as const;
    const frame = palmSection(rig, target, palm);
    assert.ok(frame);
    const tip = Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 0.1 });
    // Allow accumulated roundoff from a plane alignment and quaternion rotation.
    assert.ok(nclose(frame.position.z, -0.075, 16 * Number.EPSILON));
    assert.ok(nclose(tip.z, 0, 16 * Number.EPSILON) && tip.y > 0);
    assert.ok(nclose(frame.position.x + tip.x, 0, 16 * Number.EPSILON));
    assert.equal(palmSection({ ...rig, geometry: undefined }, target, palm), undefined);
    assert.equal(palmSection(rig, { ...target, lateral: -1 }, palm), undefined);
    assert.equal(palmSection(rig, { ...target, lateral: 3 }, palm), undefined);
    const front = palmSection(rig, { ...target, face: "front", lateral: 0.25 }, palm);
    assert.ok(front);
    const other = Q.rotateVector(front.rotation, { x: 0, y: 0, z: 0.1 });
    assert.ok(nclose(front.position.z, 0.125, 16 * Number.EPSILON));
    assert.ok(nclose(front.position.x + other.x, 0, 16 * Number.EPSILON) && other.y > 0);
  }
});
