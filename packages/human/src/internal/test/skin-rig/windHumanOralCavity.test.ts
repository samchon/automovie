import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { windHumanOralCavity } from "./windHumanOralCavity";

/**
 * Build an open-front box (back + 4 walls of `mouth.sac`, open front rim on `head.face` at x = 0).
 * Cavity spans x in [-0.04, 0], y in [-0.01, 0.01], z in [-0.02, 0.02].
 */
function buildSyntheticOralPocket(): {
  readonly positions: Float64Array;
  readonly indices: Uint32Array;
  readonly coordinates: Float64Array;
  readonly owners: readonly string[];
} {
  // Vertices 0..3: front rim at x = 0 (owned by head.face).
  // Vertices 4..7: back wall at x = -0.04 (owned by mouth.sac).
  const positions: Float64Array = new Float64Array([
    0, -0.01, -0.02, // 0
    0, -0.01, 0.02, // 1
    0, 0.01, 0.02, // 2
    0, 0.01, -0.02, // 3
    -0.04, -0.01, -0.02, // 4
    -0.04, -0.01, 0.02, // 5
    -0.04, 0.01, 0.02, // 6
    -0.04, 0.01, -0.02, // 7
  ]);
  const indices: Uint32Array = new Uint32Array([
    // Back wall (outward -X)
    4, 7, 6, 4, 6, 5,
    // Bottom wall (outward -Y)
    0, 4, 5, 0, 5, 1,
    // Top wall (outward +Y)
    3, 2, 6, 3, 6, 7,
    // Right wall (outward +Z)
    1, 5, 6, 1, 6, 2,
    // Left wall (outward -Z)
    0, 3, 7, 0, 7, 4,
  ]);
  const owners: readonly string[] = ["head.face", "mouth.sac"];
  const coordinates: Float64Array = new Float64Array(8 * 3);
  for (let v: number = 0; v < 8; ++v) coordinates[3 * v] = v < 4 ? 0 : 1;
  return { positions, indices, coordinates, owners };
}

describe("windHumanOralCavity", (): void => {
  test("distinguishes an interior point from a nearby outside-cap point sharing the same nearest owner", (): void => {
    const pocket = buildSyntheticOralPocket();
    // Place an additional anterior mouth.sac vertex near the opening so both interior
    // and outside-cap test points can share `mouth.sac` as their nearest vertex.
    const positions: Float64Array = new Float64Array([...pocket.positions, -0.001, 0, 0]);
    const coordinates: Float64Array = new Float64Array([...pocket.coordinates, 1, 0, 0]);
    const interior: AutoMovieVector3Tuple = [-0.015, 0, 0];
    const outsideCap: AutoMovieVector3Tuple = [0.004, 0, 0];

    const nearestOwner = (pt: AutoMovieVector3Tuple): string => {
      let bestD2: number = Infinity;
      let bestOwner: number = -1;
      for (let v: number = 0; v < positions.length / 3; ++v) {
        const dx: number = positions[3 * v]! - pt[0];
        const dy: number = positions[3 * v + 1]! - pt[1];
        const dz: number = positions[3 * v + 2]! - pt[2];
        const d2: number = dx * dx + dy * dy + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestOwner = coordinates[3 * v]!;
        }
      }
      return pocket.owners[bestOwner]!;
    };
    assert.equal(nearestOwner(interior), "mouth.sac");
    assert.equal(nearestOwner(outsideCap), "mouth.sac");

    const insideResult = windHumanOralCavity({
      positions,
      indices: pocket.indices,
      coordinates,
      owners: pocket.owners,
      point: interior,
    });
    const outsideResult = windHumanOralCavity({
      positions,
      indices: pocket.indices,
      coordinates,
      owners: pocket.owners,
      point: outsideCap,
    });
    assert.equal(insideResult.closed, true);
    assert.equal(insideResult.inside, true);
    assert.equal(outsideResult.closed, true);
    assert.equal(outsideResult.inside, false);
  });

  test("rejects absent mouth.sac owner and unclosable or absent rims", (): void => {
    const pocket = buildSyntheticOralPocket();
    const noOwner = windHumanOralCavity({
      ...pocket,
      owners: ["head.face", "head.other"],
      point: [-0.015, 0, 0],
    });
    assert.equal(noOwner.closed, false);

    // Close the front rim with mouth.sac triangles so there is no opening rim at all.
    const noRimIndices: Uint32Array = new Uint32Array([...pocket.indices, 0, 1, 2, 0, 2, 3]);
    const allSacCoords: Float64Array = Float64Array.from(
      { length: pocket.coordinates.length },
      (_: unknown, i: number): number => (i % 3 === 0 ? 1 : 0),
    );
    const noRim = windHumanOralCavity({
      ...pocket,
      indices: noRimIndices,
      coordinates: allSacCoords,
      point: [-0.015, 0, 0],
    });
    assert.equal(noRim.closed, false);

    // Split into two disconnected open pockets so the rim has two loops (unclosable as one).
    const shiftedPositions: Float64Array = new Float64Array([
      ...pocket.positions,
      ...Array.from(pocket.positions, (val: number, i: number): number => (i % 3 === 0 ? val + 1 : val)),
    ]);
    const shiftedIndices: Uint32Array = new Uint32Array([
      ...pocket.indices,
      ...Array.from(pocket.indices, (idx: number): number => idx + 8),
    ]);
    const shiftedCoords: Float64Array = new Float64Array([
      ...pocket.coordinates,
      ...pocket.coordinates,
    ]);
    const multiLoop = windHumanOralCavity({
      positions: shiftedPositions,
      indices: shiftedIndices,
      coordinates: shiftedCoords,
      owners: pocket.owners,
      point: [-0.015, 0, 0],
    });
    assert.equal(multiLoop.closed, false);
  });
});
