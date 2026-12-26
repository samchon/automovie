import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieExport } from "../../../export";
import { captureSurface } from "./captureSurface";
import type { ISurfaceMoment } from "./ISurfaceMoment";

test("copies only what moves of a later moment, until the connections change", (): void => {
  // A producer writes each sample into the same arrays.
  const mesh: IAutoMovieMesh = {
    positions: new Float32Array(9),
    normals: new Float32Array(9),
    uvs: new Float32Array(6),
    indices: new Uint32Array([0, 1, 2]),
    skin: null,
  };
  const surface: AutoMovieExport.ISurface = {
    id: "coat",
    interval: { start: 0, end: 3 },
    times: [0, 1, 2, 3],
    sample: (second: number): AutoMovieExport.ISurfaceSample => {
      mesh.positions[0] = second;
      mesh.normals![2] = 1 + second;
      if (second === 3) mesh.indices![0] = 2;
      return { mesh } as AutoMovieExport.ISurfaceSample;
    },
  } as unknown as AutoMovieExport.ISurface;
  const charged: number[] = [];
  const spans: ISurfaceMoment[][] | null = captureSurface(
    surface,
    new Map(surface.times.map((second: number): [number, number] => [second, second])),
    (bytes: number): boolean => Boolean(charged.push(bytes)),
    [],
    ({ reason }): void => assert.fail(reason),
  );
  assert.deepEqual(spans!.map((span) => span.map(({ time }) => time)), [[0, 1, 2], [3]]);
  const [first, second]: readonly ISurfaceMoment[] = spans![0]!;
  assert.deepEqual([first!, second!].map(({ mesh }) => [mesh.positions[0], mesh.normals![2]]), [[0, 1], [1, 2]]);
  assert.equal(second!.mesh.uvs, first!.mesh.uvs);
  assert.equal(second!.mesh.indices, first!.mesh.indices);
  assert.deepEqual([...first!.mesh.indices!], [0, 1, 2]);
  assert.deepEqual([...spans![1]![0]!.mesh.indices!], [2, 1, 2]);
  // Three vertices of 32-bit positions, normals and coordinates with three indices, then positions and normals.
  assert.deepEqual(charged, [36 + 36 + 24 + 12, 72, 72, 108]);
});
