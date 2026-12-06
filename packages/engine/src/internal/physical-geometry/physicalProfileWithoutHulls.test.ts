import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalProfileWithoutHulls } from "./physicalProfileWithoutHulls";

describe("physicalProfileWithoutHulls", () => {
  const TRANSFORM = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const points = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  const hull: IAutoMoviePhysicalShapeHull = {
    kind: "hull",
    id: "wedge",
    material: "wood",
    transform: TRANSFORM,
    points,
    hull: { faces: [], vertices: points, centre: { x: 0.25, y: 0.25, z: 0.25 }, radius: 1, depth: 0, buried: 0, tolerance: 0 },
  };
  const sphere: IAutoMoviePhysicalShape = { kind: "sphere", id: "knob", material: "wood", transform: TRANSFORM, radius: 0.1 };
  const segment = { bone: "root", shapes: [hull, sphere] } as unknown as IAutoMoviePhysicalSegment;
  const profile = { id: "crate", segments: [segment] } as unknown as IAutoMoviePhysicalProfile;

  test("drops only the derived hull and keeps every authored field", () => {
    const authored: IAutoMoviePhysicalProfile = physicalProfileWithoutHulls(profile);
    const [stripped, kept] = authored.segments[0]!.shapes;
    assert.deepEqual(stripped, { kind: "hull", id: "wedge", material: "wood", transform: TRANSFORM, points });
    assert.equal(kept, sphere);
    assert.equal(authored.id, "crate");
  });

  test("leaves the source profile and an already authored hull unchanged", () => {
    physicalProfileWithoutHulls(profile);
    assert.equal(segment.shapes[0], hull);
    assert.ok(hull.hull !== undefined);
    const again: IAutoMoviePhysicalProfile = physicalProfileWithoutHulls(physicalProfileWithoutHulls(profile));
    assert.deepEqual(again, physicalProfileWithoutHulls(profile));
  });
});
