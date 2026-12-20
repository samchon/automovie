import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieEntity } from "@automovie/interface";

import { prepareEntity } from "./prepareEntity";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareEntity", (): void => {
  test("composes effector contact frames and spherical paths on an articulated entity", (): void => {
    const axes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
    };
    const entity: IAutoMovieEntity<"hip" | "foot", never> = {
      id: "hopper",
      profile: null,
      rig: {
        id: "hopper",
        bones: [
          {
            bone: "hip",
            parent: null,
            rest: { translation: { x: 0, y: 1, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
            joint: { type: "spherical", axes, limit: { type: "free" } },
          },
          {
            bone: "foot",
            parent: "hip",
            rest: { translation: { x: 0, y: -0.8, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
            joint: { type: "spherical", axes, limit: { type: "free" } },
          },
        ],
      },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [
        {
          id: "sole",
          link: "foot",
          kind: "foot",
          chain: ["hip", "foot"],
          contact: { position: { x: 0, y: -0.2, z: 0 }, rotation: IDENTITY },
        },
      ],
    };

    const prepared = prepareEntity(entity);
    const pitch90 = prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
    const posed = prepared.pose({
      root: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      links: { hip: pitch90 },
      travels: {},
    });
    // Hip at (0, 1, 0) turned +90° about +X carries foot (-0.8 Y) -> (0, 1, -0.8) and sole (-0.2 Y) -> (0, 1, -1.0)!
    assert.ok(Math.abs(posed.effectors.sole!.position.y - 1) <= 1e-12);
    assert.ok(Math.abs(posed.effectors.sole!.position.z + 1) <= 1e-12);
  });
});
