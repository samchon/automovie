import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieMotionHumanProp } from "@automovie/interface";


import { prepareHumanObjectAffordance } from "./prepareHumanObjectAffordance";

describe("prepareHumanObjectAffordance", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  function site(id: string, x: number): IAutoMovieAffordance {
    return {
      id,
      kind: "handle",
      frame: { translation: { x, y: 0, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
    };
  }

  test("binds rest and posed views on rigid props and evaluates travel on articulated props", () => {
    const rigid: IAutoMovieMotionHumanProp = {
      subject: "box",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      affordances: [site("knob", 0.2)],
    };
    const rigidReader = prepareHumanObjectAffordance(rigid, "knob");
    assert.equal(rigidReader.rest?.frame.translation.x, 0.2);
    assert.equal(rigidReader.articulated, undefined);
    assert.equal(rigidReader.posed([site("other", 0), site("knob", 0.5)])?.frame.translation.x, 0.5);

    const articulated: IAutoMovieMotionHumanProp = {
      ...rigid,
      articulate: (travel) => ({
        affordances: [site("knob", 0.2 + (travel.slide ?? 0))],
        shapes: [],
      }),
    };
    const artReader = prepareHumanObjectAffordance(articulated, "knob");
    assert.equal(artReader.articulated!({ slide: 0.15 })?.frame.translation.x, 0.35);
  });
});
