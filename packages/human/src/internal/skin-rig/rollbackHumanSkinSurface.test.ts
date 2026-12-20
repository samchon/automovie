import { AutoMovieCoreConstructionSkin, AutoMovieCoreSolidMeshWrite } from "@automovie/core";
import { AutoMovieGeometryConstructionState } from "@automovie/geometry";
import type { IAutoMovieConstructionState, IAutoMovieSolidBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { copyHumanSkinSurface } from "./copyHumanSkinSurface";

test("a retried seam normalizes only the surviving stations after construction rollback", (): void => {
  function compact(retry: boolean): ReturnType<typeof copyHumanSkinSurface> {
    const body: IAutoMovieSolidBody.IBody = {
      name: "joint", faces: [], blends: [],
      mesh: { positions: [], coordinates: [], indices: [], owners: [] },
    };
    const state: IAutoMovieConstructionState.IState = {
      faces: new Map(), chains: new Map(), overrides: new Map(),
      chainList: [], chainSurfaces: [], blendSurfaces: [], joins: [], trims: [], diagnostics: [],
    };
    const { mesh } = body;
    function owner(name: string): number {
      return AutoMovieCoreSolidMeshWrite.owner(mesh, {
        name,
        orientation: 1,
        jet: () => { throw new Error("Compaction must use the emitted rows"); },
      });
    }
    const host: number = owner("host");
    owner("empty");
    const write: typeof AutoMovieCoreSolidMeshWrite.vertex = AutoMovieCoreSolidMeshWrite.vertex;
    write(mesh, [0, -10, 0], host, -10, 0);
    write(mesh, [0, 0, 0], host, 2, 0);
    write(mesh, [1, 0, 0], host, 2, 1);
    write(mesh, [0, 1, 0], host, 2, 2);
    mesh.indices.push(1, 2, 3);
    if (retry) {
      const outer: IAutoMovieConstructionState.ISnapshot = AutoMovieGeometryConstructionState.snap(body, state);
      write(mesh, [0, -70, 0], owner("discarded"), -70, 0);
      mesh.indices.push(2, 1, 4);
      const inner: IAutoMovieConstructionState.ISnapshot = AutoMovieGeometryConstructionState.snap(body, state);
      write(mesh, [0, 0, 0], owner("rejected-seam"), -80, 1);
      mesh.indices.push(3, 2, 5);
      AutoMovieGeometryConstructionState.restore(body, state, inner);
      AutoMovieGeometryConstructionState.restore(body, state, outer);
    }
    const replacement: number = owner("replacement");
    write(mesh, [1, 1, 0], replacement, 5, 0);
    write(mesh, [0, 0, 0], replacement, 6, 1);
    mesh.indices.push(3, 2, 4, 5, 3, 4);
    return copyHumanSkinSurface(AutoMovieCoreConstructionSkin.mesh(body), (map) => {
      assert.deepEqual(map, Int32Array.of(-1, 0, 1, 2, 3, 4));
    });
  }
  const surface: ReturnType<typeof copyHumanSkinSurface> = compact(true);
  const single: ReturnType<typeof copyHumanSkinSurface> = compact(false);
  // `normalize` is a new function per call, so compare what it returns.
  const { normalize, ...data } = surface;
  const { normalize: expected, ...singleData } = single;
  assert.deepEqual(data, singleData);
  // The host keeps station 2 alone, so its span is zero and every share is 0.
  // The discarded rows at -70 and the trimmed row at -10 would widen it.
  // The replacement keeps stations 5 to 6.
  for (const [owner, stations, shares] of [
    [0, [-70, -10, 2], [0, 0, 0]],
    [2, [5, 5.5, 6], [0, 0.5, 1]],
  ] as const)
    stations.forEach((station: number, i: number): void => {
      assert.equal(normalize(owner, station), shares[i]);
      assert.equal(expected(owner, station), shares[i]);
    });
  assert.deepEqual(surface.owners, ["host", "empty", "replacement"]);
  assert.deepEqual(surface.indices, [0, 1, 2, 2, 1, 3, 4, 2, 3]);
  assert.deepEqual(surface.positions.slice(0, 3), surface.positions.slice(12, 15));
  assert.deepEqual(surface.normalizedCoordinates, Float64Array.of(
    0, 0, 0, 0, 0, 1, 0, 0, 2, 2, 0, 0, 2, 1, 1,
  ));
});
