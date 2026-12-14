import { nclose } from "@automovie/config";
import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IQuadrupedSkinMesh } from "./IQuadrupedSkinMesh";
import type { IQuadrupedSkinStation } from "./IQuadrupedSkinStation";
import { QUADRUPED_BARREL_LATITUDES } from "./QUADRUPED_BARREL_LATITUDES";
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

function point(mesh: IQuadrupedSkinMesh, index: number): IAutoMovieVector3 {
  const [x, y, z] = mesh.positions.slice(3 * index, 3 * index + 3);
  return { x: x!, y: y!, z: z! };
}

function circle(centre: IAutoMovieVector3): IQuadrupedSkinStation {
  return { centre, across: 1, along: 1, influences: [[0, 1]] };
}

test("domes each end on the half-ellipsoid of its depth up to the pole", (): void => {
  const mesh: IQuadrupedSkinMesh = { positions: [], indices: [], boneIndices: [], weights: [] };
  tubeQuadrupedSkin(mesh, { stations: [section(0), section(3)], sides: 6, start: 0.5, end: 0.25 });
  // Each dome has its rim and the latitudes above it, then a pole.
  const rings: number = 2 + 2 * (QUADRUPED_BARREL_LATITUDES - 1);
  assert.equal(mesh.positions.length / 3, 6 * rings + 2);
  assert.equal(mesh.indices.length / 3, 2 * 6 * (rings - 1) + 2 * 6);
  const vertices: IAutoMovieVector3[] = Array.from({ length: mesh.positions.length / 3 }, (_: unknown, i: number) => point(mesh, i));
  assert.ok(nclose(Math.min(...vertices.map(({ y }) => y)), -0.5));
  assert.ok(nclose(Math.max(...vertices.map(({ y }) => y)), 3.25));
  let domed: number = 0;
  for (const { x, y, z } of vertices) {
    // Across is X with 2 m and along is Z with 1 m on a tube up Y; a vertex
    // beyond an end lies on that end's half-ellipsoid of its dome depth.
    const beyond: number = y < 0 ? y / 0.5 : y > 3 ? (y - 3) / 0.25 : 0;
    if (beyond !== 0) ++domed;
    assert.ok(nclose((x / 2) ** 2 + z ** 2 + beyond ** 2, 1));
  }
  assert.equal(domed, 2 * (6 * (QUADRUPED_BARREL_LATITUDES - 1) + 1));
  for (let i: number = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = mesh.indices.slice(i, i + 3).map((index: number) => AutoMovieCoreVector3.subtract(point(mesh, index), { x: 0, y: 1.5, z: 0 }));
    assert.ok(AutoMovieCoreVector3.dot(a!, AutoMovieCoreVector3.cross(b!, c!)) > 0, "each face points away from the interior");
  }
});

test("mitres a right-angle bend so its section meets both runs' surfaces", (): void => {
  const mesh: IQuadrupedSkinMesh = { positions: [], indices: [], boneIndices: [], weights: [] };
  const sides: number = 8;
  tubeQuadrupedSkin(mesh, {
    stations: [circle({ x: 0, y: 0, z: 0 }), circle({ x: 0, y: 1, z: 0 }), circle({ x: 1, y: 1, z: 0 })],
    sides,
    start: 0,
    end: 0,
  });
  // The second ring is the bend's: on the vertical run's cylinder about Y
  // and on the horizontal run's cylinder about the line y = 1, z = 0.
  for (let j: number = sides; j < 2 * sides; ++j) {
    const { x, y, z } = point(mesh, j);
    assert.ok(nclose(x ** 2 + z ** 2, 1) && nclose((y - 1) ** 2 + z ** 2, 1));
    assert.ok(nclose(x + y, 1), "the section lies on the bisecting plane");
  }
});

test("keeps an explicit normal's section unstretched in its own plane", (): void => {
  const mesh: IQuadrupedSkinMesh = { positions: [], indices: [], boneIndices: [], weights: [] };
  const sides: number = 8;
  tubeQuadrupedSkin(mesh, {
    stations: [
      circle({ x: 0, y: 0, z: 0 }),
      { ...circle({ x: 0, y: 1, z: 0 }), normal: { x: 0, y: 1, z: 0 } },
      circle({ x: 1, y: 1, z: 0 }),
    ],
    sides,
    start: 0,
    end: 0,
  });
  for (let j: number = sides; j < 2 * sides; ++j) {
    const { x, y, z } = point(mesh, j);
    assert.ok(nclose(y, 1) && nclose(x ** 2 + z ** 2, 1));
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
