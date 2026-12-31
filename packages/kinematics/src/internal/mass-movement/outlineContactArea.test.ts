import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISitePlace } from "./ISitePlace";
import { outlineContactArea } from "./outlineContactArea";

const frameAt = (x: number, isTurned: boolean = false): IAutoMovieRigidTransform => ({
  position: { x, y: 0, z: 0 },
  rotation: isTurned ? { x: 0, y: 0, z: 1, w: 0 } : { x: 0, y: 0, z: 0, w: 1 },
});

/** A flat side of 0.2 m by 0.4 m. */
const flat = (at: IAutoMovieRigidTransform): ISitePlace => ({
  at,
  solid: null,
  site: {
    id: "face",
    on: { type: "link", id: "part", frame: frameAt(0) },
    surface: {
      type: "patch",
      outline: [{ x: -0.1, z: -0.2 }, { x: 0.1, z: -0.2 }, { x: 0.1, z: 0.2 }, { x: -0.1, z: 0.2 }],
    },
  },
});
const bare = (at: IAutoMovieRigidTransform): ISitePlace => ({ at, site: null, solid: null });

test("a frame without a site bears a whole flat side wherever that side lies, and beside a flat side it is not borne", (): void => {
  // One level frame between two feet, under one of them or under a crate, bears each where it stands. It has no border to cut it by.
  for (const beside of [-0.3, 0.05, 0.3]) {
    const area = outlineContactArea(bare(frameAt(0)), flat(frameAt(beside, true)), 1e-4);
    assert.ok(typeof area !== "string", `borne ${beside} m beside the frame: ${JSON.stringify(area)}`);
    const { corners, normal } = area;
    assert.equal(corners.length, 4);
    for (const x of [beside - 0.1, beside + 0.1])
      for (const z of [-0.2, 0.2])
        assert.ok(corners.some((one) => AutoMovieGeometryMath.hypot(one.x - x, one.y, one.z - z) < 1e-12), `a corner at ${x} and ${z}: ${JSON.stringify(corners)}`);
    assert.ok(normal !== null && normal.y > 1 - 1e-12);
  }

  // A flat side that bears has a border, and what lies beyond it does not lie on it.
  assert.match(String(outlineContactArea(flat(frameAt(0)), bare(frameAt(0.3)), 1e-4)), /does not lie on face/);
  assert.ok(typeof outlineContactArea(flat(frameAt(0)), bare(frameAt(0.05)), 1e-4) !== "string");
});

test("a flat side that is tilted over a frame without a site presses with its lowest edge, along the normal of the frame", (): void => {
  // The side looks down and is turned about `+X`, so its end at one Z is low and the other one high.
  const tilted = (degrees: number): IAutoMovieRigidTransform => {
    const half: number = (degrees * Math.PI) / 360;
    return { position: { x: 0.3, y: 0.05, z: 0 }, rotation: { x: 0, y: AutoMovieGeometryMath.sin(half), z: AutoMovieGeometryMath.cos(half), w: 0 } };
  };
  for (const degrees of [9, -9]) {
    // The plane has no side, so a frame that is upside down bears alike.
    for (const isTurned of [false, true]) {
      const area = outlineContactArea(bare(frameAt(0, isTurned)), flat(tilted(degrees)), 1e-4);
      assert.ok(typeof area !== "string", String(area));
      const { corners, normal } = area;
      const height: number = 0.05 - 0.2 * AutoMovieGeometryMath.sin(9 * Math.PI / 180);
      assert.equal(corners.length, 2, JSON.stringify(corners));
      for (const x of [0.2, 0.4])
        assert.ok(corners.some((one) => AutoMovieGeometryMath.hypot(one.x - x, one.y - height) < 1e-12), `an end at ${x}: ${JSON.stringify(corners)}`);
      assert.ok(Math.abs(corners[0]!.z - corners[1]!.z) < 1e-12);
      assert.ok(normal !== null && normal.y > 1 - 1e-12, JSON.stringify(normal));
    }
  }

  // A tilt within the tolerance is none: 0.4 m turned by 0.01 degrees rises by 0.07 mm.
  const level = outlineContactArea(bare(frameAt(0)), flat(tilted(0.01)), 1e-4);
  assert.ok(typeof level !== "string" && level.corners.length === 4);
});
