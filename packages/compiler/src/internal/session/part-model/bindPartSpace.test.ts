import type {
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cubeModel, saloonRooms } from "../../test/saloonRooms";
import { bindPartSpace } from "./bindPartSpace";

const CUBE: IAutoMoviePartUse = cubeModel("cube", 0.1).root;

function resolve(id: string): IAutoMoviePartUse | null {
  return id === "cube" || id === "saloon" ? CUBE : null;
}

function cube(name: string, use: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartSpace["places"][number] {
  return {
    name,
    frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
    use: { part: { type: "reference", target: "part-model", id: "cube" }, ...use },
  };
}

describe("bindPartSpace AC26", () => {
  test("binds one declared space once and keeps its copies one object", () => {
    let reads: number = 0;
    const place = cube("plain");
    const counted = {
      ...place,
      get use(): IAutoMoviePartUse {
        ++reads;
        return place.use;
      },
    };
    const inner: IAutoMoviePartSpace = { type: "space", id: "inner", places: [counted] };
    const frame = place.frame;
    const cost = (copies: number): number => {
      reads = 0;
      const { space, errors } = bindPartSpace(
        {
          type: "space",
          id: "outer",
          places: [],
          children: Array.from({ length: copies }, (_, i) => ({ name: `c${i}`, frame, space: inner })),
        },
        resolve,
      );
      assert.deepEqual(errors, []);
      assert.equal(new Set(space.children!.map((child) => child.space)).size, 1);
      return reads;
    };
    const once: number = cost(1);
    assert.ok(once > 0);
    assert.equal(cost(4), once);
  });

  test("knows by the path of each copy which occurrence has values of its own", () => {
    const { isOverridden, errors } = bindPartSpace(
      saloonRooms({ places: [cube("plain"), cube("own", { values: { size: 1 } })] }),
      resolve,
    );
    assert.deepEqual(errors, []);
    for (const child of ["r0", "r1"]) {
      assert.equal(isOverridden([`${child}/own`]), true);
      assert.equal(isOverridden([`${child}/plain`]), false);
      assert.equal(isOverridden([`${child}/wing/ground/saloon`]), false);
    }
    assert.equal(isOverridden(["own"]), false);
  });

  test("tells of a fault where the space states it, and ends in a space within itself", () => {
    const children: IAutoMoviePartSpace.IChild[] = [];
    const looped: IAutoMoviePartSpace = {
      type: "space",
      id: "looped",
      places: [
        cube("sound"),
        cube("unseeded", {
          draw: {
            family: "cube",
            units: { size: "m" },
            bands: {
              size: {
                minimum: 0.1,
                maximum: 0.2,
                unit: "m",
                source: { type: "estimate", reason: "test fixture" },
              },
            },
          },
        }),
      ],
      children,
    };
    children.push({ name: "in", frame: cube("").frame, space: looped });
    const { errors, warnings } = bindPartSpace(
      { type: "space", id: "outer", places: [], children },
      resolve,
    );
    assert.deepEqual(errors, []);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0]!.kind, "missing");
    assert.deepEqual(warnings[0]!.segments.slice(0, 6), ["children", 0, "space", "places", 1, "use"]);
  });
});
