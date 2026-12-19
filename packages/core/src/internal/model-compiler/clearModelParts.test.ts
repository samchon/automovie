import { vclose } from "@automovie/config";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelContext } from "./IModelContext";
import { ModelFormCache } from "./ModelFormCache";
import { createModelContext } from "./createModelContext";
import { placeModelMembers } from "./placeModelMembers";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const BLOCK: IAutoMovieModelElement = {
  id: "block",
  shape: { type: "box", width: 2, height: 2, depth: 2 },
};
const BALL: IAutoMovieModelElement = {
  id: "ball",
  shape: { type: "sphere", radius: 1 },
};

function place(
  parts: readonly IAutoMovieModelElement[],
  offset: Partial<IAutoMovieVector3>,
  clear: Partial<IAutoMovieModelConnection.IClear>,
  turn: Partial<IAutoMovieVector3> = {},
): IModelContext {
  const context: IModelContext = createModelContext(
    {
      name: "clear",
      dimensions: {
        family: "clear",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts,
      connections: [
        {
          parent: { part: null, offset, turn },
          child: { part: parts[0]!.id },
          clear: { parts: ["block"], toward: UP, gap: 0, ...clear },
        },
      ],
      physics: null,
    },
    new ModelFormCache(),
  );
  placeModelMembers(context);
  return context;
}

function settle(...input: Parameters<typeof place>): IAutoMovieVector3 {
  const { members, errors } = place(...input);
  assert.deepEqual(errors, []);
  return members.get(input[0][0]!.id)!.frame!.position;
}

describe("clearModelParts", () => {
  it("rests a ball on a block's face, edge and corner", () => {
    for (const [x, z] of [
      [0.3, -0.4],
      [1.6, 0.2],
      [1.5, 1.5],
    ] as const) {
      const over: number = Math.max(0, x - 1) ** 2 + Math.max(0, z - 1) ** 2;
      for (const y of [0, 5, -7])
        assert.ok(
          vclose(settle([BALL, BLOCK], { x, y, z }, {}), {
            x,
            y: 1 + Math.sqrt(1 - over),
            z,
          }),
        );
    }
  });

  it("keeps the stated gap, and touches a ball as another ball", () => {
    const gap: number = 0.25;
    assert.ok(
      vclose(settle([BALL, BLOCK], { x: 1.5 }, { gap }), {
        x: 1.5,
        y: 1 + Math.sqrt(1.25 * 1.25 - 0.25),
        z: 0,
      }),
    );
    const other: IAutoMovieModelElement = {
      ...BALL,
      id: "block",
      shape: { type: "sphere", radius: 2 },
    };
    const toward: IAutoMovieVector3 = { x: 3, y: 0, z: 4 };
    assert.ok(
      vclose(settle([BALL, other], {}, { gap, toward }), {
        x: 3.25 * 0.6,
        y: 0,
        z: 3.25 * 0.8,
      }),
    );
  });

  it("rests a round bar across another bar, at the sum of their radii", () => {
    const bar: IAutoMovieModelElement = {
      id: "bar",
      shape: { type: "cylinder", radius: 0.05, height: 1 },
    };
    const neck: IAutoMovieModelElement = {
      id: "block",
      shape: {
        type: "strut",
        radius: 0.2,
        from: { part: null, offset: { z: -1 } },
        to: { part: null, offset: { z: 1 } },
      },
    };
    assert.ok(
      vclose(settle([bar, neck], { z: 0.3 }, { gap: 0.01 }, { z: -90 }), {
        x: 0,
        y: 0.26,
        z: 0.3,
      }),
    );
  });

  it("holds the gap under what hangs from the part, moved with it", () => {
    const hook: IAutoMovieModelElement = {
      id: "hook",
      shape: {
        type: "strut",
        radius: 0.1,
        from: { part: "ball", offset: { y: -1 } },
        to: { part: "ball", offset: { y: -1.5 } },
      },
    };
    const context: IModelContext = place(
      [BALL, hook, BLOCK],
      {},
      { with: ["hook"] },
    );
    assert.deepEqual(context.errors, []);
    assert.ok(
      vclose(context.members.get("ball")!.frame!.position, { x: 0, y: 2.5, z: 0 }),
    );
    assert.ok(
      vclose(context.members.get("hook")!.frame!.position, {
        x: 0,
        y: 1.25,
        z: 0,
      }),
    );
  });

  it("refuses a part that passes beside the others", () => {
    const { errors } = place([BALL, BLOCK], { x: 3 }, {});
    assert.deepEqual(
      errors.map(({ axis }) => axis),
      ["ball"],
    );
  });
});
