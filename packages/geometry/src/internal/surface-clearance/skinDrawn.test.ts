import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometrySurfaceClearanceOperations as Clearance } from "../../index";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

describe("AutoMovieGeometrySurfaceClearanceOperations", (): void => {
  test("prepareOutside measures analytic cylinder and convex box distances", (): void => {
    const cylDist = Clearance.prepareOutside({
      kind: "cylinder",
      id: "drum",
      material: "steel",
      transform: { position: { x: 1, y: 2, z: 0 }, rotation: STILL.rotation },
      radius: 0.5,
      halfLength: 1,
    });
    assert.ok(cylDist !== null);
    assert.equal(cylDist({ x: 1, y: 2, z: 0 }), 0);
    assert.ok(Math.abs(cylDist({ x: 2, y: 2, z: 0 }) - 0.5) < 1e-12);
    assert.ok(Math.abs(cylDist({ x: 2, y: 4, z: 0 }) - Math.hypot(0.5, 1)) < 1e-12);

    const boxDist = Clearance.prepareOutside({
      kind: "box",
      id: "block",
      material: "wood",
      transform: STILL,
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    });
    assert.ok(boxDist !== null);
    assert.equal(boxDist({ x: 0, y: 0, z: 0 }), 0);
    assert.ok(Math.abs(boxDist({ x: 1.5, y: 0, z: 0 }) - 1) < 1e-9);
  });

  test("skinDrawn maps vertices bound to an offset rotated helper joint with explicit binds into the owning link frame", (): void => {
    // Owner link sits at world (1, 0, 0). Helper joint is a child of owner at local (0, 2, 0)
    // rotated 90 degrees about Z. Its skin bind transform matches its world rest pose.
    // The solid on owner is a box centered at owner local (0, 2, 0) with half-extents 0.5,
    // so world (1, 2, 0) is inside the owner solid and world (1, 2.8, 0) is 0.3 m outside it.
    const quarterZ: IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0, z: Math.PI / 2 });

    const ownerLink: IAutoMovieRigLink = {
      id: "owner",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "ownerBox",
          material: "mat",
          transform: { position: { x: 0, y: 2, z: 0 }, rotation: STILL.rotation },
          halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
        },
      ],
    };

    const skinRig: IAutoMovieSkinRig = {
      rig: {
        id: "helperRig",
        type: "rig",
        links: [
          ownerLink,
          {
            id: "helper",
            mass: null,
            solids: [],
          },
        ],
        joints: [
          {
            id: "ownerToHelper",
            parent: "owner",
            child: "helper",
            frame: { position: { x: 0, y: 2, z: 0 }, rotation: quarterZ },
            motion: { type: "axes", axes: [] },
          },
        ],
      },
      root: { position: { x: 1, y: 0, z: 0 }, rotation: STILL.rotation },
    };

    const skinnedPart: IAutoMovieModelPart = {
      id: "sleeve",
      name: "sleeve",
      attachedBone: null,
      material: "mat",
      transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          // One triangle whose corners in model space are (1, 2.0, 0), (1, 2.2, 0), (1, 2.8, 0).
          // In owner's frame (owner at (1, 0, 0)), those are (0, 2.0, 0), (0, 2.2, 0), (0, 2.8, 0).
          // Distance to ownerBox centered at (0, 2, 0) halfExtents 0.5 is 0, 0, and 0.3 m.
          positions: [1, 2.0, 0, 1, 2.2, 0, 1, 2.8, 0],
          indices: [0, 1, 2],
          normals: null,
          uvs: null,
          skin: {
            joints: ["helper"],
            binds: [
              {
                translation: { x: 1, y: 2, z: 0 },
                rotation: quarterZ,
                scale: { x: 1, y: 1, z: 1 },
              },
            ],
            influences: 1,
            boneIndices: [0, 0, 0],
            weights: [1, 1, 1],
          },
        },
      },
    };

    const solidsByLink = Clearance.linkSolids([ownerLink]);
    const result = Clearance.skinDrawn(
      [ownerLink],
      [skinnedPart],
      skinRig,
      new Map(),
      solidsByLink,
    );
    assert.equal(result.lost, false);
    const distance: number | undefined = result.far.get("owner");
    assert.ok(distance !== undefined);
    // Without the helper-to-owner composition fix, the vertex would land near (0.8, 0, 0) in
    // helper's frame and report ~1.53 m instead of 0.3 m!
    assert.ok(Math.abs(distance - 0.3) < 1e-9, `expected 0.3, got ${distance}`);
  });
});
