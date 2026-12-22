import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { walkablePatches } from "../internal/test/archetypes/walkablePatches";
import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieError,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { TREE_BANDS } from "../internal/vegetation-geometry/TREE_BANDS";
import type { AutoMovieArchetypeTree } from "../models/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

function box(
  x: number,
  z: number,
  width: number,
  depth: number,
): readonly { x: number; z: number }[] {
  return [
    { x, z },
    { x: x + width, z },
    { x: x + width, z: z + depth },
    { x, z: z + depth },
  ];
}

/** A level 40 by 30 m parcel with a lawn, a pond, a lane across it and a bench. */
function parcel(
  rest: Partial<IAutoMovieTerrainRecipe> = {},
): IAutoMovieTerrainRecipe {
  return {
    size: { width: 40, depth: 30 },
    meshTolerance: 0.01,
    color: "#85846a",
    relief: { kind: "level", height: 0 },
    regions: { lawn: { outline: box(2, 2, 4, 4), color: "#89cb89" } },
    water: { pond: { outline: box(30, 20, 4, 4), height: -0.5, color: "#618ca2", shoulder: 1, slope: 0.5 } },
    paths: {
      lane: {
        points: [
          { type: "local", x: 5, z: 15 },
          { type: "local", x: 35, z: 15 },
        ],
        width: 2,
        shoulder: 1,
        slope: 0.5,
      },
    },
    amenities: { bench: { x: 20, z: 5 } },
    ...rest,
  };
}

/** The parcel the public call declares, as the environment compiler places it. */
function declare(recipe: IAutoMovieTerrainRecipe, seed?: number): IAutoMovieEnvironmentTerrain {
  return AutoMovieArchetypeEnvironment.terrain({ file: "src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts", line: 61, column: 10 },recipe, seed);
}

function terrainHeight(
  environment: IAutoMovieCompiledEnvironment,
): (x: number, z: number) => number | null {
  const space = environment.spaces.find(({ surfaces }) =>
    surfaces.includes("yard/land/ground"),
  );
  assert.ok(space);
  return (x: number, z: number): number | null => {
    const point = requireArchetypeFixture(environmentCompiler.environment.ground({
      environment,
      spaceId: space.id,
      x,
      z,
    }));
    return point === null ? null : point.height;
  };
}
function compile(recipe: IAutoMovieTerrainRecipe, seed: number = 5): IAutoMovieCompiledEnvironment {
  const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts", line: 82, column: 18 },
    id: "yard",
    entries: [{ id: "land", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts", line: 84, column: 29 }, content: declare(recipe, seed) }],
    ...(seed === undefined ? {} : { seed }),
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function refuse(recipe: IAutoMovieTerrainRecipe): readonly IAutoMovieError[] {
  const declared = AutoMovieArchetypeEnvironment.terrain({ file: "src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts", line: 93, column: 20 }, recipe, 5);

  const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts", line: 95, column: 18 },
    id: "yard", seed: 5,
    entries: [{ id: "land", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts", line: 97, column: 29 }, content: declared }],
  });
  assert.ok(!result.success, "the parcel refuses");
  return result.errors;
}

describe("a terrain parcel declared by the public call", (): void => {
  test("walks the ground and its paths but not its water", (): void => {
    const place = compile(parcel());
    const walkable = walkablePatches(place).map(({ surfaceId }) => surfaceId);
    assert.ok(walkable.includes("yard/land/ground"));
    assert.ok(!walkable.includes("yard/land/water/pond"));
    const heightAt = terrainHeight(place);
    assert.ok(nclose(heightAt(10, 10)!, 0), "level ground stands at the relief");
  });

  test("gives a path one route of its width, both ends on the ground", (): void => {
    const place = compile(parcel());
    const graph = requireArchetypeFixture(environmentCompiler.environment.routeGraph(place));
    const lane = graph.links.find(({ sections }) => sections[0]?.points[0].x === 5);
    assert.ok(lane);
    assert.equal(lane.sections.length, 1);
    assert.equal(lane.sections[0]!.width, 2);
    assert.deepEqual(lane.sections[0]!.points.map(({ x, z }) => ({ x, z })), [
      { x: 5, z: 15 },
      { x: 35, z: 15 },
    ]);
    const heightAt = terrainHeight(place);
    for (const [name, x] of [["start", 5], ["end", 35]] as const) {
      const anchor = environmentAnchor(place, "land", "paths", "lane", name).position;
      assert.ok(nclose(anchor.x, x), name);
      assert.ok(nclose(anchor.z, 15), name);
      assert.ok(nclose(anchor.y, heightAt(anchor.x, anchor.z)!), name);
    }
  });

  test("rests a point on the ground at its plan place", (): void => {
    const place = compile(parcel());
    const bench = environmentAnchor(place, "land", "amenities", "bench").position;
    const heightAt = terrainHeight(place);
    assert.ok(nclose(bench.x, 20));
    assert.ok(nclose(bench.z, 5));
    assert.ok(nclose(bench.y, heightAt(20, 5)!));
  });

  test("refuses a point on water by naming it", (): void => {
    const errors = refuse(parcel({ amenities: { dock: { x: 32, z: 22 } } }));
    assert.ok(
      errors.some(({ path, reason }) => `${path} ${reason}`.includes("dock")),
      JSON.stringify(errors),
    );
  });
});

describe("the ground of a terrain parcel", (): void => {
  test("stands a plane relief at its height plus its rise along X and Z", (): void => {
    const place = compile({
      size: { width: 40, depth: 30 },
      meshTolerance: 0.01,
      color: "#85846a",
      relief: { kind: "plane", height: 1,slope: { risePerX: 0.05, risePerZ: -0.02 } },
    });
    const heightAt = terrainHeight(place);
    for (const [x, z] of [
      [5, 5],
      [20, 12],
      [35, 25],
    ] as const)
      assert.ok(
        // A plane is linear, so any triangulation of it interpolates it exactly.
        nclose(heightAt(x, z)!, 1 + 0.05 * x - 0.02 * z, 1e-9),
        `${x}, ${z}: ${heightAt(x, z)}`,
      );
  });

  test("supports nothing inside a hole or a cut pad and the ground around both", (): void => {
    const place = compile({
      size: { width: 40, depth: 30 },
      meshTolerance: 0.01,
      color: "#85846a",
      relief: { kind: "level", height: 0 },
      holes: [box(5, 5, 4, 4)],
      pads: { slab: { outline: box(25, 10, 6, 6), height: 0, shoulder: 1, slope: 0.5, cut: true } },
    });
    const heightAt = terrainHeight(place);
    assert.equal(heightAt(7, 7), null, "the hole holds no ground");
    assert.equal(heightAt(28, 13), null, "the cut pad holds no ground");
    for (const [x, z] of [
      [2, 2],
      [15, 20],
      [35, 25],
    ] as const)
      assert.ok(nclose(heightAt(x, z)!, 0), `${x}, ${z}`);
  });
});

describe("a disk of trees on a terrain parcel", (): void => {
  const disk = (count: number): IAutoMovieTerrainRecipe => ({
    size: { width: 40, depth: 40 },
    meshTolerance: 0.01,
    color: "#85846a",
    relief: { kind: "level", height: 0 },
    trees: { grove: { center: { x: 20, z: 20 }, radius: 8, count, scale: 1 } },
  });
  function plants(place: IAutoMovieCompiledEnvironment): readonly IAutoMovieExplicitInstanceTransform[] {
    const set = requireArchetypeFixture(environmentCompiler.environment.instances(place)).find(({ path }) => path[0] === "land" && path[1] === "trees/grove");
    assert.ok(set !== undefined);
    return set.transforms;
  }

  test("stands the stated count inside the disk, on the ground, alike and unturned", (): void => {
    const place = compile(disk(6), 2);
    const trees = plants(place);
    assert.equal(trees.length, 6);
    const heightAt = terrainHeight(place);
    for (const { translation: { x, y, z }, rotation, scale } of trees) {
      assert.ok(Math.hypot(x - 20, z - 20) <= 8 + 1e-9, "inside the disk");
      assert.ok(nclose(heightAt(x, z)!, y), "on the ground");
      assert.ok(qclose(rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-9), "unturned");
      assert.ok(vclose(scale, { x: 1, y: 1, z: 1 }, 1e-9), "unscaled");
    }
  });

  test("refuses more trees than the disk holds with the number that fits, and that number stands", (): void => {
    const errors = refuse(disk(100000));
    assert.deepEqual(
      errors.map(({ path }) => path),
      // The declaration plants the recipe's grove under its `trees/` planting.
      ['$.entries.land.content.plantings["trees/grove"].count'],
    );
    const [error] = errors;
    assert.ok(error !== undefined && "feasible" in error, JSON.stringify(error));
    const feasible = error.feasible;
    assert.ok(feasible?.kind === "range", JSON.stringify(feasible));
    const fits: number = feasible.maximum!;
    assert.ok(fits >= 1 && fits < 100000, `${fits}`);
    assert.equal(plants(compile(disk(fits))).length, fits);
  });
});

describe("a sloping terrain parcel", (): void => {
  test("refuses a lane and a pond that ask for different heights, naming both", (): void => {
    const errors = refuse(
      parcel({
        relief: { kind: "plane", height: 0, slope: { risePerX: 0.05, risePerZ: 0 } },
      }),
    );
    const text: string = errors.map(({ path, reason }) => `${path} ${reason}`).join("\n");
    assert.ok(errors.length > 0, "it refuses");
    assert.ok(/lane/.test(text) && /pond/.test(text), text);
  });

  test("refuses a way steeper than its own limit, naming it", (): void => {
    const errors = refuse(
      parcel({
        water: {},
        relief: { kind: "plane", height: 0, slope: { risePerX: 0.4, risePerZ: 0 } },
        paths: {
          lane: {
            points: [
              { type: "local", x: 5, z: 15 },
              { type: "local", x: 15, z: 15 },
            ],
            width: 2,
            shoulder: 1,
            maxSlope: 0.1,
            slope: 0.5,
          },
        },
      }),
    );
    assert.ok(
      errors.some(({ path, reason }) => `${path} ${reason}`.includes("lane")),
      JSON.stringify(errors),
    );
  });
});

describe("a wood of real trees on a terrain parcel", (): void => {
  const OUTLINE = box(8, 3, 24, 24);
  const content = (count?: number): IAutoMovieTerrainRecipe =>
    parcel({
      woods: {
        wood: {
          outline: OUTLINE,
          spacing: 3,
          ...(count === undefined ? {} : { count }),
          species: { whiteOak: 1, douglasFir: 1 },
          variation: 1,
          scale: 1,
        },
      },
    });
  function plants(
    place: IAutoMovieCompiledEnvironment,
  ): readonly IAutoMovieExplicitInstanceTransform[] {
    const [set] = requireArchetypeFixture(environmentCompiler.environment.instances(place));
    assert.ok(set !== undefined);
    return set.transforms;
  }

  test("stands every tree in its outline, apart, on the ground and clear of the lane", (): void => {
    const place = compile(content());
    const trees = plants(place);
    assert.ok(trees.length > 1, "a wood has trees");
    const heightAt = terrainHeight(place);
    trees.forEach(({ translation: { x, y, z } }, i): void => {
      assert.ok(x >= 8 && x <= 32 && z >= 3 && z <= 27, "inside the wood's outline");
      assert.ok(nclose(heightAt(x, z)!, y), "on the ground");
      assert.ok(Math.abs(z - 15) > 1, "clear of half the lane");
      for (const { translation } of trees.slice(i + 1))
        assert.ok(
          Math.hypot(translation.x - x, translation.z - z) >= 3,
          "at least the spacing apart",
        );
    });
  });

  test("plants both species of the wood", (): void => {
    const kinds = new Set(plants(compile(content())).map(({ prototype }) => prototype));
    assert.deepEqual([...kinds].sort(), ["douglasFir", "whiteOak"]);
  });

  test("grows the same wood from the same declaration", (): void => {
    assert.deepEqual(plants(compile(content())), plants(compile(content())));
  });

  test("keeps the first of a smaller count and refuses one that does not fit by the number that does", (): void => {
    const all = plants(compile(content()));
    assert.deepEqual(plants(compile(content(3))), all.slice(0, 3));
    const [error] = refuse(content(all.length + 1));
    assert.ok(error !== undefined && "feasible" in error);
    assert.deepEqual(error.feasible, { kind: "range", minimum: 1, maximum: all.length, whole: true, unit: "" });
  });
});

describe("the trees of a wood, each its own", (): void => {
  /** A level 120 m square holding a wood of over a hundred oaks and firs. */
  const stand = (wood: Partial<IAutoMovieTerrainRecipe.IWoods> = {}): IAutoMovieTerrainRecipe => ({
    size: { width: 120, depth: 120 },
    meshTolerance: 0.01,
    color: "#85846a",
    relief: { kind: "level", height: 0 },
    woods: {
      wood: {
        outline: box(5, 5, 110, 110),
        spacing: 8,
        species: { whiteOak: 1, douglasFir: 1 },
        variation: 1,
        scale: 1,
        ...wood,
      },
    },
  });
  function plants(place: IAutoMovieCompiledEnvironment): readonly IAutoMovieExplicitInstanceTransform[] {
    const [set] = requireArchetypeFixture(environmentCompiler.environment.instances(place));
    assert.ok(set !== undefined);
    return set.transforms;
  }
  /** Each species' model height and trunk, as the declaration drew them. */
  function models(recipe: IAutoMovieTerrainRecipe, seed: number = 5): ReadonlyMap<string, { height: number; dbh: number }> {
    const [planting] = declare(recipe, seed).plantings ?? [];
    assert.ok(planting !== undefined);
    return new Map(
      planting.species.map(({ id, model }) => {
        assert.ok(model.type === "model");
        const { height, dbh } = requireArchetypeFixture(
          environmentCompiler.model.product(model, { type: "dimensions" }),
        );
        return [id, { height: height!, dbh: dbh! }];
      }),
    );
  }
  const alike = plants(compile(stand({ variation: 0 })));
  const varied = plants(compile(stand()));

  test("plants every tree alike and unturned at no variation", (): void => {
    for (const { rotation, scale } of alike) {
      assert.deepEqual(rotation, { x: 0, y: 0, z: 0, w: 1 });
      assert.deepEqual(scale, { x: 1, y: 1, z: 1 });
    }
  });

  test("keeps every place, species and order of the alike wood", (): void => {
    assert.ok(alike.length >= 100, `${alike.length} trees`);
    assert.deepEqual(
      varied.map(({ id, translation, prototype }) => ({ id, translation, prototype })),
      alike.map(({ id, translation, prototype }) => ({ id, translation, prototype })),
    );
  });

  test("turns the trees to every quarter of the circle", (): void => {
    const quarters = new Set(
      varied.map(({ rotation: { y, w } }): number => {
        const yaw: number = (2 * Math.atan2(y, w) + 2 * Math.PI) % (2 * Math.PI);
        return Math.floor(yaw / (Math.PI / 2));
      }),
    );
    assert.deepEqual([...quarters].sort((a, b) => a - b), [0, 1, 2, 3]);
  });

  test("keeps every tree's height and trunk in its kind's bands, apart from its height and trunk", (): void => {
    const own = models(stand());
    const heights = new Set<number>();
    for (const { prototype, scale } of varied) {
      const kind = prototype as AutoMovieArchetypeTree.Kind;
      const { height, dbh } = own.get(kind)!;
      const band = TREE_BANDS[kind];
      assert.ok(scale.x === scale.z, "the crown widens evenly");
      assert.ok(height * scale.y >= band.height.minimum - 1e-9 && height * scale.y <= band.height.maximum + 1e-9, kind);
      assert.ok(dbh * scale.x >= band.dbh.minimum - 1e-9 && dbh * scale.x <= band.dbh.maximum + 1e-9, kind);
      heights.add(scale.y);
    }
    assert.equal(heights.size, varied.length, "no two trees share a height");
    assert.ok(varied.some(({ scale }) => scale.x !== scale.y), "height and width differ");
  });

  test("grows the same wood from the same seed and another from another", (): void => {
    assert.deepEqual(plants(compile(stand(), 7)), plants(compile(stand(), 7)));
    assert.notDeepEqual(plants(compile(stand(), 8)), plants(compile(stand(), 7)));
    assert.deepEqual(declare(stand(), 7).plantings, declare(stand(), 7).plantings);
  });

  test("keeps every widest trunk off the lane and inside the parcel over twenty seeds", (): void => {
    const recipe = parcel({
      woods: { wood: { outline: box(8, 3, 24, 24), spacing: 3, species: { whiteOak: 1, douglasFir: 1 }, variation: 1, scale: 1 } },
    });
    for (let seed = 0; seed < 20; seed++) {
      const own = models(recipe, seed);
      for (const { prototype, translation: { x, z }, scale } of plants(compile(recipe, seed))) {
        const radius: number = (own.get(prototype!)!.dbh * scale.x) / 2;
        assert.ok(Math.abs(z - 15) - radius >= 1 - 1e-9, `seed ${seed}: clear of half the lane`);
        assert.ok(x - radius >= 0 && x + radius <= 40 && z - radius >= 0 && z + radius <= 30, `seed ${seed}`);
      }
    }
  });

  test("leans the wood's trees toward one heading, within the stated angle", (): void => {
    const leaning = plants(compile(stand({ lean: { toward: 90, most: 4, spread: 0 } })));
    for (const { rotation } of leaning) {
      // The model's up turned by the plant's rotation.
      const { x, y, z, w } = rotation;
      const up = { x: 2 * (x * y - w * z), y: 1 - 2 * (x * x + z * z), z: 2 * (y * z + w * x) };
      const tilt: number = (Math.acos(Math.min(1, up.y)) * 180) / Math.PI;
      assert.ok(tilt <= 4 + 1e-9, `${tilt} degrees`);
      if (tilt > 1e-6) assert.ok(up.x > 0 && Math.abs(up.z) < 1e-9, "toward +X");
    }
  });
});

describe("one terrain name shared by a path, trees, a wood and an amenity", (): void => {
  test("publishes each feature under its own kind with one shared name", (): void => {
    const recipe: IAutoMovieTerrainRecipe = {
      size: { width: 40, depth: 40 },
      meshTolerance: 0.01,
      color: "#85846a",
      relief: { kind: "level", height: 0 },
      paths: {
        copse: {
          points: [
            { type: "local", x: 2, z: 34 },
            { type: "local", x: 38, z: 34 },
          ],
          width: 2,
          shoulder: 1,
          slope: 0.5,
        },
      },
      trees: { copse: { center: { x: 32, z: 8 }, radius: 5, count: 2, scale: 1 } },
      woods: {
        copse: {
          outline: box(2, 2, 12, 12),
          spacing: 3,
          species: { whiteOak: 1 },
          variation: 1,
          scale: 1,
        },
      },
      amenities: { copse: { x: 26, z: 26 } },
    };
    const place = compile(recipe, 3);
    environmentAnchor(place, "land", "paths", "copse", "start");
    environmentAnchor(place, "land", "paths", "copse", "end");
    environmentAnchor(place, "land", "amenities", "copse");
    assert.deepEqual(
      requireArchetypeFixture(environmentCompiler.environment.instances(place)).map(({ path }) => path),
      [["land", "trees/copse"], ["land", "woods/copse"]],
    );
  });

  test("grades a pad at its height, with its shoulder and slope changing the falloff", (): void => {
    const recipe = (pad: IAutoMovieTerrainRecipe.IPad): IAutoMovieTerrainRecipe => ({
      size: { width: 40, depth: 40 },
      meshTolerance: 0.01,
      color: "#85846a",
      relief: { kind: "level", height: 0 },
      pads: { yard: pad },
    });
    const heightAt = (pad: IAutoMovieTerrainRecipe.IPad, x: number) => {
      const place = compile(recipe(pad));
      return terrainHeight(place)(x, 20)!;
    };
    const pad = { height: 0.5, outline: box(18, 18, 4, 4), shoulder: 1, slope: 0.5 };
    assert.ok(nclose(heightAt(pad, 20), 0.5, 1e-6), "pad centre at its height");
    const wide = { ...pad, shoulder: 4, slope: 4 };
    assert.ok(
      heightAt(wide, 23.5) > heightAt(pad, 23.5),
      "a wider shoulder carries the grade farther out",
    );
  });

  test("returns the ground at the stated slope past the level half of the stated shoulder", (): void => {
    const heightAt = (pad: IAutoMovieTerrainRecipe.IPad, x: number) =>
      terrainHeight(
        compile({
          size: { width: 40, depth: 40 },
          meshTolerance: 0.01,
          color: "#85846a",
          relief: { kind: "level", height: 0 },
          pads: { yard: pad },
        }),
      )(x, 20)!;
    // The pad's +X edge stands at x = 22.
    const plain = {
      height: 0.5, outline: box(18, 18, 4, 4), shoulder: 1, slope: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
    };
    assert.ok(nclose(heightAt(plain, 22.5), 0.5, 1e-6), "level half of 1 m");
    assert.ok(nclose(heightAt(plain, 23), 0.25, 1e-6), "0.5 m on at one in two");
    const stated = { ...plain, shoulder: 3, slope: 1.5 };
    assert.ok(nclose(heightAt(stated, 23.5), 0.5, 1e-6), "level half of 3 m");
    assert.ok(nclose(heightAt(stated, 23.7), 0.2, 1e-6), "0.2 m on at 1.5 in 1");
  });
});
