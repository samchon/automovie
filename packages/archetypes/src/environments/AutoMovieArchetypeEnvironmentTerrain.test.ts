import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler, AutoMovieCoreSpace } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieError,
  IAutoMovieExplicitInstanceTransform,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeTree } from "../nature/AutoMovieArchetypeTree";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";

const GRADE = { margin: 1, cut: 0.5, fill: 0.5 } as const;

function box(
  x: number,
  z: number,
  width: number,
  depth: number,
): { type: "rectangle"; x: number; z: number; width: number; depth: number } {
  return { type: "rectangle", x, z, width, depth };
}

/** A real tree of the archetypes as a species, its stem as wide as its trunk. */
function species(
  kind: AutoMovieArchetypeTree.Kind,
  stem: number,
): IAutoMovieEnvironmentSpecies {
  return {
    id: kind,
    model: {
      type: "compiled",
      model: requireArchetypeFixture(AutoMovieArchetypeTree.create({ kind }, 1)),
    },
    stem,
  };
}

/** A level 40 by 30 m parcel with a lawn, a pond, a lane across it and a bench. */
function parcel(
  rest: Partial<IAutoMovieEnvironmentTerrain> = {},
): IAutoMovieEnvironmentTerrain {
  return {
    type: "terrain",
    width: 40,
    depth: 30,
    relief: { type: "plane" },
    finish: { color: "#806040" },
    tolerance: 0.05,
    regions: [{ id: "lawn", outline: box(2, 2, 4, 4), finish: { color: "#40a040" } }],
    water: [
      { id: "pond", outline: box(30, 20, 4, 4), height: -0.5, grade: GRADE, finish: { color: "#2030ff" } },
    ],
    paths: [
      {
        id: "lane",
        points: [
          { type: "local", x: 5, z: 15 },
          { type: "local", x: 35, z: 15 },
        ],
        width: 2,
        grade: GRADE,
      },
    ],
    amenities: [{ id: "bench", at: { x: 20, z: 5 } }],
    ...rest,
  };
}

function compile(
  entries: IAutoMovieEnvironmentEntry[],
): IAutoMovieCompiledEnvironment {
  const result = AutoMovieCoreEnvironmentCompiler.compile({ id: "yard", entries });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function refuse(entries: IAutoMovieEnvironmentEntry[]): readonly IAutoMovieError[] {
  const result = AutoMovieCoreEnvironmentCompiler.compile({ id: "yard", entries });
  assert.ok(!result.success, "the parcel refuses");
  return result.errors;
}

describe("a terrain parcel of the compiler", (): void => {
  test("walks the ground and its paths but not its water", (): void => {
    const place = compile([{ id: "land", content: parcel() }]);
    const space = place.stage.space!;
    assert.ok(space.walkable.includes("yard/land/ground"));
    assert.ok(!space.walkable.includes("yard/land/water/pond"));
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(space);
    assert.ok(nclose(heightAt(10, 10)!, 0), "level ground stands at the relief");
  });

  test("gives a path one route of its width, both ends on the ground", (): void => {
    const place = compile([{ id: "land", content: parcel() }]);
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
    const place = compile([{ id: "land", content: parcel() }]);
    const bench = place.anchors["land/amenities/bench"]!.translation;
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    assert.ok(nclose(bench.x, 20));
    assert.ok(nclose(bench.z, 5));
    assert.ok(nclose(bench.y, heightAt(20, 5)!));
  });

  test("refuses a point on water by naming it", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: parcel({ amenities: [{ id: "dock", at: { x: 32, z: 22 } }] }),
      },
    ]);
    assert.ok(errors.some(({ path }) => path.includes("dock")), JSON.stringify(errors));
  });
});

describe("a sloping terrain parcel", (): void => {
  test("refuses a lane and a pond that ask for different heights, naming both", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: parcel({ relief: { type: "plane", risePerX: 0.05 } }),
      },
    ]);
    const [error] = errors;
    assert.ok(error !== undefined);
    assert.equal(error.path, "entries.land.content.paths.lane");
    assert.match(error.reason, /paths\.lane and water\.pond/);
    assert.ok((error.value as number) > 0, "it gives the difference in height");
  });

  test("refuses a way steeper than its own limit, leg by leg", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: parcel({
          water: [],
          paths: [
            {
              id: "lane",
              points: [
                { type: "local", x: 5, z: 15 },
                { type: "local", x: 15, z: 15, height: 4 },
              ],
              width: 2,
              maximumSlope: 0.1,
              grade: { margin: 1, cut: 1, fill: 1 },
            },
          ],
        }),
      },
    ]);
    assert.ok(
      errors.some(({ path }) => path.startsWith("entries.land.content.paths.lane")),
      JSON.stringify(errors),
    );
  });
});

describe("a wood of real trees on a terrain parcel", (): void => {
  const AREA = { type: "disk", center: { x: 20, z: 15 }, radius: 12 } as const;
  const content = (count?: number): IAutoMovieEnvironmentTerrain =>
    parcel({
      plantings: [
        {
          id: "wood",
          area: AREA,
          spacing: 3,
          ...(count === undefined ? {} : { count }),
          species: [species("whiteOak", 0.3), species("douglasFir", 0.25)],
        },
      ],
    });
  function plants(
    place: IAutoMovieCompiledEnvironment,
  ): readonly IAutoMovieExplicitInstanceTransform[] {
    const [set] = place.runtime.world.instanceSets;
    assert.ok(set !== undefined && set.layout.kind === "explicit");
    return set.layout.transforms;
  }

  test("stands every tree in its area, apart, on the ground and clear of the lane", (): void => {
    const place = compile([{ id: "land", content: content() }]);
    const trees = plants(place);
    assert.ok(trees.length > 1, "a wood has trees");
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    trees.forEach(({ translation: { x, y, z }, prototype }, i): void => {
      assert.ok(Math.hypot(x - 20, z - 15) <= 12, "inside the grove's disk");
      assert.ok(nclose(heightAt(x, z)!, y), "on the ground");
      const stem: number = prototype === "whiteOak" ? 0.3 : 0.25;
      assert.ok(Math.abs(z - 15) > 1 + stem, "clear of half the lane and the stem");
      for (const { translation } of trees.slice(i + 1))
        assert.ok(
          Math.hypot(translation.x - x, translation.z - z) >= 3,
          "at least the spacing apart",
        );
    });
  });

  test("plants both species of the wood", (): void => {
    const place = compile([{ id: "land", content: content() }]);
    const kinds = new Set(plants(place).map(({ prototype }) => prototype));
    assert.deepEqual([...kinds].sort(), ["douglasFir", "whiteOak"]);
  });

  test("grows the same wood from the same declaration", (): void => {
    const first = plants(compile([{ id: "land", content: content() }]));
    const second = plants(compile([{ id: "land", content: content() }]));
    assert.deepEqual(first, second);
  });

  test("keeps the first of a smaller count and refuses one that does not fit by the number that does", (): void => {
    const all = plants(compile([{ id: "land", content: content() }]));
    assert.deepEqual(plants(compile([{ id: "land", content: content(3) }])), all.slice(0, 3));
    const [error] = refuse([{ id: "land", content: content(all.length + 1) }]);
    assert.ok(error !== undefined && "feasible" in error);
    assert.equal((error.feasible as { maximum: number }).maximum, all.length);
  });
});
