import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler, AutoMovieCoreSpace } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieError,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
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
    relief: { kind: "level" },
    regions: { lawn: { outline: box(2, 2, 4, 4), color: { r: 0.25, g: 0.6, b: 0.25 } } },
    water: { pond: { outline: box(30, 20, 4, 4), height: -0.5 } },
    paths: {
      lane: {
        points: [
          { type: "local", x: 5, z: 15 },
          { type: "local", x: 35, z: 15 },
        ],
        width: 2,
      },
    },
    amenities: { bench: { x: 20, z: 5 } },
    ...rest,
  };
}

/** The parcel the public call declares, as the environment compiler places it. */
function declare(recipe: IAutoMovieTerrainRecipe): IAutoMovieEnvironmentTerrain {
  return requireArchetypeFixture(AutoMovieArchetypeEnvironment.terrain(recipe)());
}

function compile(recipe: IAutoMovieTerrainRecipe): IAutoMovieCompiledEnvironment {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries: [{ id: "land", content: declare(recipe) }],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function refuse(recipe: IAutoMovieTerrainRecipe): readonly IAutoMovieError[] {
  const declared = AutoMovieArchetypeEnvironment.terrain(recipe)();
  if (!declared.success) return declared.errors;
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries: [{ id: "land", content: declared.value }],
  });
  assert.ok(!result.success, "the parcel refuses");
  return result.errors;
}

describe("a terrain parcel declared by the public call", (): void => {
  test("walks the ground and its paths but not its water", (): void => {
    const place = compile(parcel());
    const space = place.stage.space!;
    assert.ok(space.walkable.includes("yard/land/ground"));
    assert.ok(!space.walkable.includes("yard/land/water/pond"));
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(space);
    assert.ok(nclose(heightAt(10, 10)!, 0), "level ground stands at the relief");
  });

  test("gives a path one route of its width, both ends on the ground", (): void => {
    const place = compile(parcel());
    const [lane] = place.runtime.world.routes;
    assert.equal(lane!.allowedFormationWidth, 2);
    assert.deepEqual(lane!.waypoints, [
      { x: 5, z: 15 },
      { x: 35, z: 15 },
    ]);
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    for (const [name, x] of [["start", 5], ["end", 35]] as const) {
      const anchor = place.anchors[`land/paths/lane/${name}`]!.translation;
      assert.ok(nclose(anchor.x, x), name);
      assert.ok(nclose(anchor.z, 15), name);
      assert.ok(nclose(anchor.y, heightAt(anchor.x, anchor.z)!), name);
    }
  });

  test("rests a point on the ground at its plan place", (): void => {
    const place = compile(parcel());
    const bench = place.anchors["land/amenities/bench"]!.translation;
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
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

describe("a sloping terrain parcel", (): void => {
  test("refuses a lane and a pond that ask for different heights, naming both", (): void => {
    const errors = refuse(
      parcel({
        relief: { kind: "plane", slope: { risePerX: 0.05, risePerZ: 0 } },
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
        relief: { kind: "plane", slope: { risePerX: 0.4, risePerZ: 0 } },
        paths: {
          lane: {
            points: [
              { type: "local", x: 5, z: 15 },
              { type: "local", x: 15, z: 15 },
            ],
            width: 2,
            maxSlope: 0.1,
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
        },
      },
    });
  function plants(
    place: IAutoMovieCompiledEnvironment,
  ): readonly IAutoMovieExplicitInstanceTransform[] {
    const [set] = place.runtime.world.instanceSets;
    assert.ok(set !== undefined && set.layout.kind === "explicit");
    return set.layout.transforms;
  }

  test("stands every tree in its outline, apart, on the ground and clear of the lane", (): void => {
    const place = compile(content());
    const trees = plants(place);
    assert.ok(trees.length > 1, "a wood has trees");
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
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
    assert.equal((error.feasible as { maximum: number }).maximum, all.length);
  });
});
