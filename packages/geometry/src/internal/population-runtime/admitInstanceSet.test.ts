import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieExplicitInstanceTransform, IAutoMovieInstanceSetDesign } from "@automovie/interface";

import type { IPopulationFinding } from "./IPopulationFinding";
import { admitInstanceSet } from "./admitInstanceSet";

function set(overrides: Partial<IAutoMovieInstanceSetDesign>): IAutoMovieInstanceSetDesign {
  return {
    id: "grove",
    model: "tree",
    count: 3,
    layout: { kind: "scatter", radius: 5 },
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 1,
    variation: { scale: { min: 1, max: 1 }, palette: ["#2f6f2f"], traits: [] },
    ...overrides,
  };
}

function at(id: string, own: Partial<IAutoMovieExplicitInstanceTransform> = {}): IAutoMovieExplicitInstanceTransform {
  return {
    id,
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
    ...own,
  };
}

function admit(
  design: IAutoMovieInstanceSetDesign,
  waypoints: { x: number; z: number }[] | null = null,
): { admitted: IAutoMovieInstanceSetDesign; paths: string[] } {
  const found: IPopulationFinding[] = [];
  const route = waypoints && { id: "lane", waypoints, width: 1 };
  const admitted: IAutoMovieInstanceSetDesign = admitInstanceSet(design, route, (finding) => found.push(finding));
  return { admitted, paths: found.map(({ path }) => path) };
}

describe("admitInstanceSet", () => {
  test("places the members that have a transform and draws a missing prototype by weight", () => {
    const design = set({
      prototypes: [{ id: "ash", model: "ash", weight: 1 }],
      layout: { kind: "explicit", transforms: [at("a", { prototype: "ghost" }), at("b", { prototype: "ash" })] },
    });
    const { admitted, paths } = admit(design);
    assert.equal(admitted.count, 2);
    assert.deepEqual(admitted.layout, { kind: "explicit", transforms: [at("a"), at("b", { prototype: "ash" })] });
    assert.deepEqual(paths, ["layout.transforms", "layout.transforms[0].prototype"]);
    assert.throws(() => admitInstanceSet(design, null), /slot 2 has no explicit transform/);
  });

  test("keeps every member of a grid that is too small, and tells it", () => {
    const layout = { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } } as const;
    assert.deepEqual(admit(set({ layout })), { admitted: set({ layout }), paths: ["count"] });
    assert.deepEqual(admit(set({ layout, count: 2 })).paths, []);
  });

  test("stands one member on a route without length and throws for a route that is missing", () => {
    const design = set({ layout: { kind: "along-route", route: "lane", lateralJitter: 0 } });
    const point = { x: 5, z: 5 };
    const { admitted, paths } = admit(design, [point, point]);
    assert.equal(admitted.count, 1);
    assert.deepEqual(paths, ["layout.route"]);
    assert.equal(admit(design, [point, { x: 6, z: 5 }]).admitted.count, 3);
    assert.throws(() => admit(design), /references unavailable route "lane"/);
  });

  test("never draws a weight that names no share", () => {
    for (const weight of [-1, NaN, Infinity]) {
      const { admitted, paths } = admit(set({ prototypes: [{ id: "elm", model: "elm", weight }] }));
      assert.deepEqual(admitted.prototypes, [{ id: "elm", model: "elm", weight: 0 }]);
      assert.deepEqual(paths, ["prototypes[0].weight"]);
    }
  });

  test("keeps the models' colours where no swatch is stated", () => {
    const variation = { ...set({}).variation, palette: [] };
    const bare = admit(set({ variation }));
    assert.deepEqual(bare.admitted.variation, { ...variation, palette: ["#ffffff"], tint: true });
    assert.deepEqual(bare.paths, ["variation.palette"]);

    // One member's own swatch still replaces its model's colours.
    const some = admit(set({
      count: 2,
      variation,
      layout: { kind: "explicit", transforms: [at("a", { palette: "#112233" }), at("b")] },
    }));
    assert.deepEqual(some.admitted.variation, { ...variation, palette: ["#ffffff"] });

    // A set whose members all state their colour needs no palette.
    const all = admit(set({
      count: 1,
      variation,
      layout: { kind: "explicit", transforms: [at("a", { palette: "#112233" })] },
    }));
    assert.deepEqual(all.paths, []);
  });

  test("throws for a set without a member, since it has nothing to compile", () => {
    assert.throws(() => admit(set({ count: 0 })), /has no member to place/);
    assert.throws(() => admit(set({ layout: { kind: "explicit", transforms: [] } })), /has no member to place/);
  });
});
