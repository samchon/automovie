import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayout,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPopulationFinding } from "./IPopulationFinding";
import { admitPopulation } from "./admitPopulation";

function population(
  overrides: Partial<IAutoMoviePopulationDesign>,
): IAutoMoviePopulationDesign {
  return {
    id: "grove",
    model: "tree",
    count: 3,
    layout: { kind: "scatter", over: { radius: 5 } },
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 1,
    variation: { scale: { min: 1, max: 1 }, palette: ["#2f6f2f"], traits: [] },
    ...overrides,
  };
}

function at(
  id: string,
  own: Partial<IAutoMovieExplicitInstanceTransform> = {},
): IAutoMovieExplicitInstanceTransform {
  return {
    id,
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
    ...own,
  };
}

function admit(
  design: IAutoMoviePopulationDesign,
  waypoints: { x: number; z: number }[] | null = null,
): { admitted: ReturnType<typeof admitPopulation>; paths: string[] } {
  const found: IPopulationFinding[] = [];
  const admitted: ReturnType<typeof admitPopulation> = admitPopulation(
    design,
    waypoints === null ? [] : [{ id: "lane", waypoints, width: 1 }],
    (finding) => found.push(finding),
  );
  return { admitted, paths: found.map(({ path }) => path) };
}

describe("admitPopulation", () => {
  test("places the members that have a transform and draws a missing prototype by weight", () => {
    const design = population({
      prototypes: [{ id: "ash", model: "ash", weight: 1 }],
      layout: {
        kind: "explicit",
        transforms: [at("a", { prototype: "ghost" }), at("b", { prototype: "ash" })],
      },
    });
    const { admitted, paths } = admit(design);
    assert.equal(admitted.count, 2);
    assert.deepEqual(admitted.layout, {
      kind: "explicit",
      transforms: [at("a"), at("b", { prototype: "ash" })],
    });
    assert.deepEqual(paths, ["layout.transforms", "layout.transforms[0].prototype"]);
    assert.throws(() => admitPopulation(design, []), /slot 2 has no explicit transform/);
  });

  test("keeps every member of a grid that is too small, and tells it", () => {
    const layout: IAutoMoviePopulationLayout = {
      kind: "grid",
      rows: 1,
      columns: 2,
      spacing: { x: 1, z: 1 },
    };
    assert.deepEqual(admit(population({ layout })), {
      admitted: { ...population({ layout }), heroes: [] },
      paths: ["count"],
    });
    assert.deepEqual(admit(population({ layout, count: 2 })).paths, []);
  });

  test("gives the last block the members that the blocks leave, and none that are missing", () => {
    const block = {
      count: 2,
      layout: { kind: "grid", rows: 1, columns: 4, spacing: { x: 1, z: 1 } },
    } as const;
    for (const [count, counts, paths] of [
      [4, [2, 2], []],
      [5, [2, 3], ["blocks"]],
      [3, [2, 1], ["blocks"]],
      [2, [2], ["blocks"]],
    ] as const) {
      const answer = admit(population({ count, blocks: [block, block] }));
      assert.equal(answer.admitted.count, count);
      assert.deepEqual(answer.admitted.blocks!.map((each) => each.count), counts);
      assert.deepEqual(answer.paths, paths);
    }
  });

  test("stands one member on a route without length and throws for a route that is missing", () => {
    const design = population({
      layout: { kind: "path", along: { route: "lane" } },
    });
    const point = { x: 5, z: 5 };
    const { admitted, paths } = admit(design, [point, point]);
    assert.equal(admitted.count, 1);
    assert.deepEqual(paths, ["layout.along.route"]);
    assert.equal(admit(design, [point, { x: 6, z: 5 }]).admitted.count, 3);
    assert.throws(() => admit(design), /has no member to place/);
    assert.throws(() => admitPopulation(design, []), /references unavailable route "lane"/);
  });

  test("places as many as a path, an outline or a region holds, and tells the rest", () => {
    const along = { points: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }] };
    const spaced = admit(population({ layout: { kind: "path", along, spacing: 3 } }));
    assert.equal(spaced.admitted.count, 2);
    assert.deepEqual(spaced.paths, ["layout.along"]);

    const corner = [{ x: -1, z: 0 }, { x: 0, z: 0 }, { x: -1, z: 1 }];
    const layout = { kind: "grid", rows: 2, columns: 2, spacing: { x: 1, z: 1 } } as const;
    // Of the four places at x ±0.5 the triangle holds the first alone.
    const cut = admit(population({ layout: { ...layout, outline: corner } }));
    assert.equal(cut.admitted.count, 1);
    assert.deepEqual(cut.paths, ["layout.outline"]);

    const flat = { outline: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }] };
    assert.throws(
      () => admitPopulation(population({ layout: { kind: "scatter", over: flat } }), []),
      /has no extent/,
    );
  });

  test("tells how many members of a scatter found no place as far apart as asked", () => {
    const layout = { kind: "scatter", over: { radius: 1 }, apart: 3 } as const;
    const { admitted, paths } = admit(population({ layout }));
    assert.equal(admitted.count, 3);
    assert.deepEqual(paths, ["layout.apart"]);
    assert.deepEqual(admit(population({ layout: { ...layout, apart: 1e-3 } })).paths, []);
  });

  test("never draws a weight that names no share", () => {
    for (const weight of [-1, NaN, Infinity]) {
      const { admitted, paths } = admit(
        population({ prototypes: [{ id: "elm", model: "elm", weight }] }),
      );
      assert.deepEqual(admitted.prototypes, [{ id: "elm", model: "elm", weight: 0 }]);
      assert.deepEqual(paths, ["prototypes[0].weight"]);
    }
  });

  test("keeps the models' colours where no swatch is stated", () => {
    const variation = { scale: { min: 1, max: 1 }, palette: [], traits: [] };
    const bare = admit(population({ variation }));
    assert.deepEqual(bare.admitted.variation, {
      ...variation,
      palette: ["#ffffff"],
      tint: true,
    });
    assert.deepEqual(bare.paths, ["variation.palette"]);

    // One member's own swatch still replaces its model's colours.
    const some = admit(
      population({
        count: 2,
        variation,
        layout: { kind: "explicit", transforms: [at("a", { palette: "#112233" }), at("b")] },
      }),
    );
    assert.deepEqual(some.admitted.variation, { ...variation, palette: ["#ffffff"] });

    // A population whose members all state their colour needs no palette.
    const all = admit(
      population({
        count: 1,
        variation,
        layout: { kind: "explicit", transforms: [at("a", { palette: "#112233" })] },
      }),
    );
    assert.deepEqual(all.paths, []);
  });

  test("throws for a population without a member, since it has nothing to compile", () => {
    assert.throws(() => admit(population({ count: 0 })), /has no member to place/);
    assert.throws(
      () => admit(population({ layout: { kind: "explicit", transforms: [] } })),
      /has no member to place/,
    );
  });
});
