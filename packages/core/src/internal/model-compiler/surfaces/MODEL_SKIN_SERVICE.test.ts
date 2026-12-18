import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShape,
  IAutoMovieModelShapeSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compileModelDeclaration } from "../compileModelDeclaration";

/** A cover over one upright part that follows a bar inside it. */
function coat(shape: IAutoMovieModelShape): IAutoMovieModelDeclaration {
  return {
    name: "coat",
    dimensions: {
      family: "coat",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      { id: "block", shape },
      {
        id: "bone",
        shape: {
          type: "strut",
          radius: 0.01,
          from: { part: "block", align: { y: "min" } },
          to: { part: "block", align: { y: "max" } },
        },
      },
      {
        id: "coat",
        shape: {
          type: "skin",
          tubes: [{ type: "cover", parts: ["block"], bones: ["bone"] }],
        },
      },
    ],
    connections: [],
    joints: [],
    physics: null,
  };
}

/** One cover over an egg cut in three upright sectors, each on its own bar. */
function sectors(height: number, width: number): IAutoMovieModelDeclaration {
  const base: number = 0.08 * height;
  const middle: number = (base + height) / 2;
  return {
    ...coat({ type: "sphere", radius: 1 }),
    parts: [
      {
        id: "sector",
        shape: {
          type: "ellipsoid",
          radii: { x: width / 2, y: (height - base) / 2, z: width / 2 },
          latitudes: 6,
          longitudes: 6,
          arc: { from: 30, to: 150 },
        },
      },
      {
        id: "bar",
        shape: {
          type: "strut",
          radius: 0.01 * width,
          from: { part: null, reach: { z: 0.03 * width } },
          to: { part: null, reach: { y: middle, z: 0.2 * width } },
        },
      },
      {
        id: "coat",
        shape: {
          type: "skin",
          tubes: [
            {
              type: "cover",
              parts: ["sector-0", "sector-1", "sector-2"],
              bones: ["bar-0", "bar-1", "bar-2"],
            },
          ],
        },
      },
    ],
    repeats: [
      {
        parts: ["sector", "bar"],
        at: { part: null, turn: { y: 60 } },
        course: { type: "circle" },
        count: 3,
      },
    ],
    connections: [
      {
        parent: { part: null, reach: { y: middle } },
        child: { part: "sector" },
      },
    ],
  };
}

describe("MODEL_SKIN_SERVICE", () => {
  test("covers a box by its eight corners", () => {
    const result = compileModelDeclaration(
      coat({ type: "box", width: 0.4, height: 2, depth: 0.6 }),
    );
    assert.ok(result.success, JSON.stringify(result));
    const { geometry } = result.value.model.parts.find(
      ({ id }) => id === "coat",
    )!;
    assert.ok(geometry.type === "mesh");
    const { positions } = geometry.mesh;
    for (const [axis, size] of [0.4, 2, 0.6].entries()) {
      const along: number[] = positions.filter((_, i) => i % 3 === axis);
      assert.ok(nclose(Math.max(...along) - Math.min(...along), size));
    }
  });

  test("covers sectors that share their corners, at any size", () => {
    const at: number[] = Array.from({ length: 13 }, (_, i) => i / 12);
    const refused: string[] = [];
    for (const height of at.map((t) => 1.524 + t * (6.096 - 1.524)))
      for (const width of at.map((t) => 1.524 + t * (4.572 - 1.524))) {
        const result = compileModelDeclaration(sectors(height, width));
        if (!result.success)
          refused.push(
            `${height} ${width} ${result.errors.map(({ reason }) => reason).join()}`,
          );
      }
    assert.deepEqual(refused, []);
  });

  test("follows the bars of a chain scaled to the floor", () => {
    const bar = (
      id: string,
      from: IAutoMovieModelAnchor,
      scaled: boolean,
    ): IAutoMovieModelDeclaration["parts"][number] => ({
      id,
      shape: {
        type: "strut",
        radius: 0.05,
        from,
        to: { ...from, axes: "model", reach: { y: -1, z: 0.2 } },
        ...(scaled
          ? { scale: { chain: ["upper", "lower"], floor: true } as const }
          : {}),
      },
    });
    const result = compileModelDeclaration({
      ...coat({ type: "sphere", radius: 1 }),
      parts: [
        bar("upper", { part: null, offset: { y: 0.5 } }, true),
        bar("lower", { part: "upper", align: { y: "max" } }, false),
        {
          id: "coat",
          shape: {
            type: "skin",
            tubes: [
              {
                type: "chain",
                sides: 8,
                bars: ["upper", "lower"].map((part) => ({
                  part,
                  across: 0.05,
                  along: 0.05,
                })),
                joints: [{ across: 0.05, along: 0.05, reach: 0.02, steps: 2 }],
              },
            ],
          },
        },
      ],
    });
    assert.ok(result.success, JSON.stringify(result));
    const { geometry } = result.value.model.parts.find(
      ({ id }) => id === "coat",
    )!;
    assert.ok(geometry.type === "mesh");
    const heights: number[] = geometry.mesh.positions.filter(
      (_, i) => i % 3 === 1,
    );
    assert.ok(Math.abs(Math.min(...heights)) < 0.02, `${Math.min(...heights)}`);
  });

  test("reaches a share of the length a bar is laid at", () => {
    const leg = (
      reach: IAutoMovieModelShapeSkin.IBlend["reach"],
    ): readonly number[] => {
      const result = compileModelDeclaration({
        ...coat({ type: "sphere", radius: 1 }),
        parts: [
          {
            id: "upper",
            shape: {
              type: "strut",
              radius: 0.05,
              from: { part: null, offset: { y: 2 } },
              to: { part: null, offset: { y: 1.2, z: 0.6 } },
            },
          },
          {
            id: "lower",
            shape: {
              type: "strut",
              radius: 0.05,
              from: { part: "upper", align: { y: "max" } },
              to: { part: null, offset: { y: 0 } },
            },
          },
          {
            id: "coat",
            shape: {
              type: "skin",
              tubes: [
                {
                  type: "chain",
                  sides: 8,
                  bars: ["upper", "lower"].map((part) => ({
                    part,
                    across: 0.05,
                    along: 0.05,
                  })),
                  joints: [{ across: 0.05, along: 0.05, reach, steps: 2 }],
                },
              ],
            },
          },
        ],
      });
      assert.ok(result.success, JSON.stringify(result));
      const { geometry } = result.value.model.parts.find(({ id }) => id === "coat")!;
      assert.ok(geometry.type === "mesh");
      return geometry.mesh.positions;
    };
    // The upper bar runs 1 m from (0, 2, 0) to (0, 1.2, 0.6).
    const shared: readonly number[] = leg({ share: 0.4, part: "upper" });
    const stated: readonly number[] = leg(0.4);
    assert.equal(shared.length, stated.length);
    for (const [i, value] of shared.entries())
      assert.ok(nclose(value, stated[i]!, 1e-12), `${i}: ${value} ${stated[i]}`);
  });

  test("refuses to cover a round part", () => {
    const result = compileModelDeclaration(
      coat({ type: "sphere", radius: 0.5 }),
    );
    assert.equal(result.success, false);
  });
});
