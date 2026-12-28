import { nclose } from "@automovie/config";
import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";

const BLOCK: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: {
    base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
  },
};

describe("partModelProvider fills, lines and beams", () => {
  test("measures and caches part-model fills via measurePartFills and propagates findings", () => {
    const runs: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    try {
      const tank = (density?: number): IAutoMoviePartAssembly => ({
        type: "assembly",
        base: "vessel",
        uses: { vessel: { part: BLOCK } },
        joins: {},
        rig: {
          channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest: 0.5 }],
        },
        outputs: [
          {
            channel: "level",
            factor: 1,
            to: {
              type: "fill",
              part: "vessel",
              share: 0.5,
              ...(density !== undefined ? { density } : {}),
            },
          },
        ],
      });

      assert.ok(
        compiler.parts.replace([
          { type: "part-model", id: "water-tank", root: { part: tank(1000) } },
          { type: "part-model", id: "bad-tank", root: { part: tank(-1) } },
        ]).success,
      );

      runs.length = 0;
      const first = compiler.model.product(
        { type: "reference", target: "part-model", id: "water-tank" },
        { type: "fills" },
      );
      const second = compiler.model.product(
        { type: "reference", target: "part-model", id: "water-tank" },
        { type: "fills" },
      );
      assert.ok(first.success && second.success);
      assert.equal(first.value.length, 1);
      assert.equal(first.value[0]!.share, 0.5);
      const halfRow = first.value[0]!.rows.find(({ share }) => share === 0.5);
      assert.ok(halfRow !== undefined);
      assert.ok(nclose(halfRow.mass.mass, 4, 1e-12));
      assert.ok(nclose(halfRow.mass.centerOfMass.y, -0.05, 1e-12));
      // Warm repeat reuses the frozen cached fills record without re-executing.
      assert.equal(runs.filter((n) => n === "partModel.fills").length, 1);
      assert.ok(Object.isFrozen(first.value));
      assert.equal(second.value, first.value);

      // Invalid density surfaces the measurePartFills range error cleanly.
      const invalid = compiler.model.product(
        { type: "reference", target: "part-model", id: "bad-tank" },
        { type: "fills" },
      );
      assert.equal(invalid.success, false);
      assert.ok(invalid.errors.some((e) => e.kind === "range"));
    } finally {
      compiler.close();
    }
  });

  test("forwards compiled lines and beams products from part-model declarations", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const farBlock: IAutoMoviePartLeaf = {
        ...BLOCK,
        ports: {
          ...BLOCK.ports,
          far: { frame: { xyz: [0.6, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      };
      const rigged: IAutoMoviePartAssembly = {
        type: "assembly",
        base: "postA",
        uses: {
          postA: { part: farBlock },
          postB: { part: BLOCK },
        },
        joins: {
          slide: {
            type: "slide",
            from: { use: "postA", name: "far" },
            to: { use: "postB", name: "base" },
            range: [0, 0.4],
            home: 0,
          },
        },
        lines: {
          cord: {
            from: { at: { use: "postA", name: "top" } },
            to: { at: { use: "postB", name: "top" } },
            radius: 0.005,
            color: "#333333",
            roughness: 0.7,
          },
        },
      };
      assert.ok(
        compiler.parts.replace([{ type: "part-model", id: "pulley", root: { part: rigged } }]).success,
      );
      const lines = compiler.model.product(
        { type: "reference", target: "part-model", id: "pulley" },
        { type: "lines" },
      );
      const beams = compiler.model.product(
        { type: "reference", target: "part-model", id: "pulley" },
        { type: "beams" },
      );
      assert.ok(lines.success, JSON.stringify(lines.success ? [] : lines.errors));
      assert.ok(beams.success, JSON.stringify(beams.success ? [] : beams.errors));
      assert.equal(lines.value.length, 1);
      assert.equal(lines.value[0]!.radius, 0.005);
      assert.deepEqual(beams.value, {});
    } finally {
      compiler.close();
    }
  });

  test("caches part-model restExtent and sites as frozen session queries across warm reads", () => {
    const runs: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    try {
      const withSite: IAutoMoviePartLeaf = {
        ...BLOCK,
        sites: {
          topFace: {
            frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "point" },
          },
        },
      };
      assert.ok(
        compiler.parts.replace([{ type: "part-model", id: "crate", root: { part: withSite } }]).success,
      );
      const ref = { type: "reference", target: "part-model", id: "crate" } as const;

      runs.length = 0;
      const extent1 = compiler.model.product(ref, { type: "restExtent" });
      const extent2 = compiler.model.product(ref, { type: "restExtent" });
      const sites1 = compiler.model.product(ref, { type: "sites" });
      const sites2 = compiler.model.product(ref, { type: "sites" });

      assert.ok(extent1.success && extent2.success && sites1.success && sites2.success);
      assert.ok(nclose(extent1.value.min.x, -0.1, 1e-12) && nclose(extent1.value.max.x, 0.1, 1e-12));
      assert.equal(sites1.value.length, 1);
      assert.equal(sites1.value[0]!.id, "topFace");
      assert.equal(runs.filter((n) => n === "partModel.restExtent").length, 1);
      assert.equal(runs.filter((n) => n === "partModel.sites").length, 1);
      assert.ok(Object.isFrozen(extent1.value));
      assert.ok(Object.isFrozen(sites1.value));
      assert.equal(extent2.value, extent1.value);
      assert.equal(sites2.value, sites1.value);
    } finally {
      compiler.close();
    }
  });
});
