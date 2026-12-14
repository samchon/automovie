import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IQuadrupedSkinMesh } from "./IQuadrupedSkinMesh";
import type { IQuadrupedSkinStation } from "./IQuadrupedSkinStation";
import { tubeQuadrupedSkin } from "./tubeQuadrupedSkin";

function section(y: number): IQuadrupedSkinStation {
  return { centre: { x: 0, y, z: 0 }, across: 2, along: 1, influences: [[3, 0.75], [7, 0.25]] };
}

test("closes both ends with outward winding and pads the skin weights", (): void => {
  const mesh: IQuadrupedSkinMesh = { positions: [], indices: [], boneIndices: [], weights: [] };
  tubeQuadrupedSkin(mesh, { stations: [section(0), section(3)], sides: 4, start: 0, end: 0 });
  // A four-sided inscribed diamond has area 4. The oriented triangles
  // enclose a three-metre prism, including a sharp rim at either end.
  assert.equal(mesh.indices.length / 3, 16);
  let volume: number = 0;
  for (let i: number = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = mesh.indices.slice(i, i + 3).map((index: number): readonly [number, number, number] => {
      const [x, y, z] = mesh.positions.slice(3 * index, 3 * index + 3);
      return [x!, y! - 1.5, z!] as const;
    });
    const [x, y, z] = a!;
    const [u, v, w] = b!;
    const [p, q, r] = c!;
    const triple: number = x * (v * r - w * q) + y * (w * p - u * r) + z * (u * q - v * p);
    assert.ok(triple > 0, "each face points away from the interior");
    volume += triple / 6;
  }
  assert.ok(nclose(volume, 12));
  for (let i: number = 0; i < mesh.positions.length / 3; ++i) {
    assert.deepEqual(mesh.boneIndices.slice(4 * i, 4 * i + 4), [3, 7, 0, 0]);
    assert.deepEqual(mesh.weights.slice(4 * i, 4 * i + 4), [0.75, 0.25, 0, 0]);
  }
});

test("refuses malformed chains before writing a partial mesh", (): void => {
  const mesh: IQuadrupedSkinMesh = { positions: [], indices: [], boneIndices: [], weights: [] };
  const crowded: IQuadrupedSkinStation = {
    ...section(1),
    influences: [0, 1, 2, 3, 4].map((joint: number): readonly [number, number] => [joint, 0.2] as const),
  };
  for (const stations of [[section(0)], [section(0), crowded], [section(0), section(1), section(0)]]) {
    assert.throws(() => tubeQuadrupedSkin(mesh, { stations, sides: 4, start: 0, end: 0 }), RangeError);
    assert.deepEqual(mesh, { positions: [], indices: [], boneIndices: [], weights: [] });
  }
});
