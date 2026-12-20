import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBuiltSpace } from "@automovie/interface";

import { prepareBuiltSpaceContainment } from "../built-space-volume/prepareBuiltSpaceContainment";
import { interiorCentre } from "./interiorCentre";

function boxCell(
  id: string,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): IAutoMovieBuiltSpace["cells"][number] {
  // Halfspace convention in builtSpaceContainsPoint: dot(normal, p) <= offset.
  return {
    id,
    planes: [
      { normal: { x: 1, y: 0, z: 0 }, offset: maxX },
      { normal: { x: -1, y: 0, z: 0 }, offset: -minX },
      { normal: { x: 0, y: 1, z: 0 }, offset: maxY },
      { normal: { x: 0, y: -1, z: 0 }, offset: -minY },
      { normal: { x: 0, y: 0, z: 1 }, offset: maxZ },
      { normal: { x: 0, y: 0, z: -1 }, offset: -minZ },
    ],
  };
}

describe("interiorCentre", (): void => {
  test("returns the bounding-box midpoint when inside and falls back to a cell centroid for an L-shaped room", (): void => {
    const rectRoom: IAutoMovieBuiltSpace = {
      id: "rect",
      kind: "room",
      parent: null,
      cells: [boxCell("c0", 0, 4, 0, 3, 0, 2)],
    };
    assert.deepEqual(
      interiorCentre(rectRoom, { min: { x: 0, y: 0, z: 0 }, max: { x: 4, y: 3, z: 2 } }, prepareBuiltSpaceContainment(rectRoom)),
      { x: 2, y: 1.5, z: 1 },
    );

    // L-shaped room: wing A [0, 1] x [0, 3] x [0, 4] and wing B [0, 4] x [0, 3] x [0, 1].
    // Overall box midpoint (2, 1.5, 2) lies outside both wings, so interiorCentre falls back to wing A's centroid (0.5, 1.5, 2)!
    const lRoom: IAutoMovieBuiltSpace = {
      id: "ell",
      kind: "room",
      parent: null,
      cells: [boxCell("wing-a", 0, 1, 0, 3, 0, 4), boxCell("wing-b", 0, 4, 0, 3, 0, 1)],
    };
    const found: ReturnType<typeof interiorCentre> = interiorCentre(
      lRoom,
      { min: { x: 0, y: 0, z: 0 }, max: { x: 4, y: 3, z: 4 } },
      prepareBuiltSpaceContainment(lRoom),
    );
    assert.ok(found !== null);
    assert.ok(Math.abs(found.x - 0.5) <= 1e-9 && Math.abs(found.y - 1.5) <= 1e-9 && Math.abs(found.z - 2) <= 1e-9);

    const empty: IAutoMovieBuiltSpace = { id: "empty", kind: "room", parent: null, cells: [] };
    assert.equal(
      interiorCentre(empty, { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } }, prepareBuiltSpaceContainment(empty)),
      null,
    );
  });
});
