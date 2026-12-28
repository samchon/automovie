import type {
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cubeModel, saloonRooms } from "../../test/saloonRooms";
import type { IPartModelSource } from "./IPartModelSource";
import { bindPartSpace } from "./bindPartSpace";

const CUBE: IAutoMoviePartUse = cubeModel("cube", 0.1).root;
const MODELS: IPartModelSource = {
  resolve: (id) => (id === "cube" || id === "saloon" ? CUBE : null),
  outline: () => ({ cyclic: false, draws: false }),
};

function cube(name: string, use: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartSpace["places"][number] {
  return {
    name,
    frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
    use: { part: { type: "reference", target: "part-model", id: "cube" }, ...use },
  };
}

describe("bindPartSpace AC26", () => {
  test.each([2, 4])("keeps slash names distinct from %i child paths in both binding tables", (count) => {
    const placed = (name: string, size: number) => cube(name, {
      part: {
        type: "assembly", base: "pin", joins: {},
        uses: { pin: { ...cube("").use, copies: [{ key: "a", values: { size } }] } },
      },
    });
    const labels = Array.from({ length: count }, (_, i) => String(i));
    const bound = bindPartSpace({
      type: "space", id: "all",
      places: labels.map((label, i) => placed(`${label}/b`, i)),
      children: labels.map((name, i) => ({
        name, frame: cube("").frame,
        space: { type: "space", id: name, places: [placed("b", i + count)] },
      })),
    }, MODELS);
    assert.deepEqual(bound.errors, []);
    for (const [i, label] of labels.entries()) {
      for (const [key, size] of [[[`${label}/b`], i], [[label, "b"], i + count]] as const) {
        const path = [JSON.stringify(key), "pin[a]"];
        assert.ok(bound.copyAt(path));
        assert.deepEqual(bound.referenceAt(path)?.given?.values, { size });
      }
    }
  });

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
        MODELS,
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
    const rows = [{ key: "a" }, { key: "b", values: { size: 2 } }];
    const { referenceAt, copyAt, errors } = bindPartSpace(
      saloonRooms({
        places: [
          cube("plain"),
          cube("own", { values: { size: 1 } }),
          cube("group", {
            part: { type: "assembly", base: "one", joins: {}, uses: { one: { ...cube("").use, copies: rows } } },
          }),
        ],
      }),
      MODELS,
    );
    assert.deepEqual(errors, []);
    for (const child of ["r0", "r1"]) {
      assert.deepEqual(referenceAt([JSON.stringify([child, "own"])])?.given?.values, { size: 1 });
      for (const path of [["plain"], ["wing", "ground", "saloon"]]) {
        const found = referenceAt([JSON.stringify([child, ...path])]);
        assert.ok(found);
        assert.equal(found.given, undefined);
      }
      const group = JSON.stringify([child, "group"]);
      assert.ok(copyAt([group, "one[a]"]));
      assert.equal(referenceAt([group, "one[a]"])!.given, undefined);
      assert.deepEqual(referenceAt([group, "one[b]"])?.given?.values, { size: 2 });
    }
    assert.equal(referenceAt([JSON.stringify(["own"])]), undefined);
    assert.equal(copyAt([JSON.stringify(["r0", "group"]), "one[c]"]), undefined);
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
      MODELS,
    );
    assert.deepEqual(errors, []);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0]!.kind, "missing");
    assert.deepEqual(warnings[0]!.segments.slice(0, 6), ["children", 0, "space", "places", 1, "use"]);
  });
});
