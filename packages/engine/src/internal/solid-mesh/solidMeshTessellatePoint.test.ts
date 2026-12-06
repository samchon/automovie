import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { solidMeshTessellatePoint } from "./solidMeshTessellatePoint";

describe("solidMeshTessellatePoint", () => {
  test("reads the surface position at the given parameters", () => {
    const calls: [number, number][] = [];
    const surface = {
      jet: (u: number, v: number): { p: [number, number, number] } => {
        calls.push([u, v]);
        return { p: [u + 1, v + 2, u * v] };
      },
    } as unknown as IAutoMovieSolidSurface;
    assert.deepEqual(solidMeshTessellatePoint(surface, 3, 4), [4, 6, 12]);
    assert.deepEqual(calls, [[3, 4]]);
  });

  test("keeps the jet's own failure", () => {
    const surface = {
      jet: (): never => {
        throw new Error("outside the domain");
      },
    } as unknown as IAutoMovieSolidSurface;
    assert.throws((): void => {
      solidMeshTessellatePoint(surface, 0, 0);
    }, /outside the domain/);
  });
});
