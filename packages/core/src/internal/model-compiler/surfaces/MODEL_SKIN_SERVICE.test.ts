import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShape,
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

  test("refuses to cover a round part", () => {
    const result = compileModelDeclaration(
      coat({ type: "sphere", radius: 0.5 }),
    );
    assert.equal(result.success, false);
  });
});
