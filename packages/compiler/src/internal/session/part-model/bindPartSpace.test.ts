import type {
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";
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
  test.each([8, 16])("binds %i keyed root copies before resolving references or drawing", (count) => {
    const copies = Array.from({ length: count }, (_, i) => ({
      key: "key/" + i, frame: cube("").frame, values: { size: i + 1 }, seed: 10 + i,
    }));
    const seen: string[] = [];
    const bound = bindPartSpace({
      type: "space", id: "room",
      places: [
        cube("row", { copies, values: { size: 90 } }),
        cube("empty", { copies: [] }),
        cube("bad", { copies: [{ key: "x", frame: cube("").frame, seed: 0.5 }] }),
      ],
    }, {
      resolve(id) { seen.push(id); return CUBE; },
      outline: () => ({ cyclic: false, draws: true }),
    });
    assert.equal(seen.length, count + 1);
    assert.deepEqual(bound.errors.map(({ segments }) => segments), [["places", 2, "use", "copies", 0, "seed"]]);
    assert.equal(bound.referenceAt([JSON.stringify(["row"])]), undefined);
    for (const [i, { key, seed }] of copies.entries()) {
      const path = [JSON.stringify(["row", key])];
      assert.ok(bound.copyAt(path));
      assert.equal(bound.copyAt(path)?.copies, undefined);
      assert.deepEqual(bound.referenceAt(path)?.given, { values: { size: i + 1 }, seed, units: {} });
      assert.equal(bound.referenceAt([JSON.stringify(["row/" + key])]), undefined);
    }
  });

  test.each([8, 16])("replaces one of %i keyed places and keeps its assembly through frame edits", (count) => {
    const runs: string[] = [];
    using live = new AutoMovieCompiler({
      observe({ name, type }) { if (type === "execute") runs.push(name); },
    });
    using cold = new AutoMovieCompiler({ capacity: 0 });
    for (const compiler of [live, cold]) assert.ok(compiler.parts.replace([cubeModel("cube", 0.1)]).success);
    const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
    const scene = (x: number, index: number): IAutoMoviePartScene => ({
      space: { type: "space", id: "house", places: [], children: [{
        name: "wing", frame: frame(x), space: {
          type: "space", id: "inner", places: [{
            name: "row", frame: frame(2), use: {
              ...CUBE, copies: Array.from({ length: count }, (_, i) => ({ key: "key/" + i, frame: frame(i) })),
            },
          }],
        },
      }] },
      bodies: [{
        id: "box", fixed: true, rig: { type: "reference", target: "part-model", id: "cube" },
        replaces: { path: ["wing", "row", "key/" + index], iterations: [] },
      }],
      bindings: [], attachments: [], statements: [], seconds: 1, body: "box",
      request: { ports: ["middle"], controls: [] },
    });
    const first = live.parts.scene(scene(0, 0));
    assert.ok(first.success, JSON.stringify(first.success ? [] : first.errors));
    try {
      const held = first.value.world("box", 0);
      assert.ok(held.success);
      assert.deepEqual(held.value.frame.xyz, [2, 0, 0]);
      for (const [x, i] of [[10, 0], [10, count - 1], [0, 0]] as const) {
        const next = live.parts.scene(scene(x, i));
        const fresh = cold.parts.scene(scene(x, i));
        assert.ok(next.success && fresh.success);
        try {
          const world = next.value.world("box", 1);
          assert.deepEqual(world, fresh.value.world("box", 1));
          assert.ok(world.success);
          assert.deepEqual(world.value.frame.xyz, [x + 2 + i, 0, 0]);
          assert.deepEqual(first.value.world("box", 0), held);
        } finally {
          next.value.close();
          fresh.value.close();
        }
      }
      assert.equal(runs.filter((name) => name === "partModel.assembleUse").length, 1);
      assert.equal(runs.filter((name) => name === "partModel.space").length, 3);
    } finally {
      first.value.close();
    }
  });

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

  test("keeps a slash-named placement distinct from a multi-segment opening path in binding tables", () => {
    const space: IAutoMoviePartSpace = {
      type: "space",
      id: "hall",
      places: [cube("wing/ground/saloon", { values: { size: 0.4 } })],
      openings: [{
        path: ["wing", "ground", "saloon"],
        mount: "middle",
        cut: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]],
        controls: [],
        use: { part: { type: "reference", target: "part-model", id: "saloon" }, values: { size: 0.9 } },
      }],
    };
    const bound = bindPartSpace(space, MODELS);
    assert.deepEqual(bound.errors, []);
    assert.deepEqual(bound.referenceAt([JSON.stringify(["wing/ground/saloon"])])?.given?.values, { size: 0.4 });
    assert.deepEqual(bound.referenceAt([JSON.stringify(["wing", "ground", "saloon"])])?.given?.values, { size: 0.9 });

    // Shared compiler consumer proof: a slash-named placement beside a multi-segment opening
    // path compiles and computes passage cleanly without colliding on internal path keys.
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([saloonModel(), cubeModel("cube", 0.2)]).success);
    const baseRooms = saloonRooms();
    const withSlashPlace: IAutoMoviePartSpace = {
      ...baseRooms,
      places: [
        {
          name: `r1/${SALOON.join("/")}`,
          frame: { xyz: [10, 1, 2], xyzw: [0, 0, 0, 1] },
          use: { part: { type: "reference", target: "part-model", id: "cube" } },
        },
      ],
    };
    const passage = compiler.parts.passage(withSlashPlace, ["r1", ...SALOON], { left: 90, right: -90 });
    assert.ok(passage.success, JSON.stringify(passage.success ? [] : passage.errors));
    assert.ok(passage.value.length > 0);
  });
});
