import type {
  IAutoMovieModelElement,
  IAutoMovieModelShapeTorus,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelContext } from "../IModelContext";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { layModelBar } from "../layModelBar";
import { windModelTorus } from "./windModelTorus";

/** A lariat whose spoke is laid. */
function lariat(): IModelContext {
  const parts: IAutoMovieModelElement[] = [
    {
      id: "loop",
      color: "#c9b48a",
      shape: { type: "torus", radius: 1, tube: 0.005, segments: 16 },
    },
    {
      id: "spoke",
      color: "#c9b48a",
      shape: {
        type: "strut",
        radius: 0.005,
        from: { part: null },
        to: { part: null, offset: { z: 1.5 } },
      },
    },
    {
      id: "stone",
      color: "#c9b48a",
      shape: { type: "box", width: 1, height: 1, depth: 1 },
    },
  ];
  const context: IModelContext = createModelContext(
    {
      name: "lariat",
      dimensions: {
        family: "lariat",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts,
      connections: [],
      physics: null,
    },
    new ModelFormCache(),
  );
  context.members.get("spoke")!.form = layModelBar(
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 1.5 },
    { radius: 0.005 },
  ).form;
  return context;
}

function turns(
  length: number,
  after?: readonly string[],
  radius: number = 0.2,
): number {
  const shape: IAutoMovieModelShapeTorus = {
    type: "torus",
    radius,
    tube: 0.005,
    winds: { length, after },
  };
  return windModelTorus(lariat(), shape);
}

describe("windModelTorus", () => {
  it("winds what the loop and the spoke leave, to within half a turn", () => {
    const turn: number = 2 * Math.PI * 0.2;
    for (const length of [12, 13.7, 15, 18.2]) {
      const left: number = length - 2 * Math.PI - 1.5;
      const count: number = turns(length, ["loop", "spoke"]);
      assert.ok(Number.isInteger(count));
      assert.ok(Math.abs(count * turn - left) <= turn / 2 + 1e-12);
    }
  });

  it("keeps one turn when nearly no rope is left", () => {
    assert.equal(turns(8, ["loop", "spoke"]), 1);
    assert.equal(turns(1, ["loop"]), 1);
  });

  it("lays a ring without a rope once", () => {
    assert.equal(
      windModelTorus(lariat(), { type: "torus", radius: 0.2, tube: 0.005 }),
      1,
    );
  });

  it("refuses a rope without length and a part that is none", () => {
    assert.throws(() => turns(0), /no positive length/);
    assert.throws(() => turns(10, ["stone"]), /no strut or torus/);
    assert.throws(() => turns(10, ["tail"]), /no part is named/);
  });
});
