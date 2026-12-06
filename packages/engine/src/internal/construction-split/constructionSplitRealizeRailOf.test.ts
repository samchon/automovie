import type {
  IAutoMovieConstructionSkinCut,
  IAutoMovieConstructionSplit,
  IAutoMovieLoftChain,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";
import { constructionSplitRealizeRailOf } from "./constructionSplitRealizeRailOf";

describe("constructionSplitRealizeRailOf", () => {
  // The child face spans stations 0..100 mm and its kept side lies upward.
  const face: IConstructionSplitRealizeFace = {
    index: 3,
    chain: { name: "child", layers: [{ y: 0 }, { y: 100 }] } as IAutoMovieLoftChain,
    surface: { name: "child", orientation: 1 } as IAutoMovieSolidSurface,
    into: 1,
    kind: "start",
    domain: [0, 100],
    read: null,
  };
  const child = (rail: number, cut?: IAutoMovieConstructionSplit.ICut): IAutoMovieConstructionSplit.IChild =>
    ({ partFace: "arm", partEnd: "bottom", rail, ...(cut === undefined ? {} : { cut }) }) as IAutoMovieConstructionSplit.IChild;
  const derived = (reach: [number, number]): IAutoMovieConstructionSkinCut.ICut =>
    ({ reach, at: (psi: number): [number, number] => [reach[0] + psi, psi] }) as unknown as IAutoMovieConstructionSkinCut.ICut;

  test("stands a rail without a cut at the end's station plus the rail, in mm", () => {
    const made = constructionSplitRealizeRailOf(child(0.02), face, undefined, null, 8);
    assert.ok(made.success);
    assert.equal(made.value.station, 20);
    assert.equal(made.value.at(1.5), 20);
    assert.equal(made.value.cut, undefined);
  });

  test("refuses a rail station outside the face's domain", () => {
    assert.deepEqual(constructionSplitRealizeRailOf(child(0), face, undefined, null, 8), {
      success: false,
      reason: "the child face arm's rail at station 0 mm lies outside its domain [0, 100] mm",
    });
  });

  test("reads the composed end's cut at its middle station", () => {
    const cut = derived([10, 30]);
    const made = constructionSplitRealizeRailOf(child(0.02), face, cut, null, 8);
    assert.ok(made.success);
    assert.equal(made.value.station, 20);
    assert.equal(made.value.at(2), 12);
    assert.equal(made.value.cut, cut);
  });

  test("refuses a cut that leaves the face's domain", () => {
    assert.deepEqual(constructionSplitRealizeRailOf(child(0.02), face, derived([10, 100]), null, 8), {
      success: false,
      reason: "the child face arm's rail at stations 10 to 100 mm leaves its domain [0, 100] mm",
    });
  });

  test("refuses an own cut without a frame to stand in", () => {
    const cut = { frame: "host", planes: [] } as unknown as IAutoMovieConstructionSplit.ICut;
    assert.deepEqual(constructionSplitRealizeRailOf(child(0.02, cut), face, undefined, null, 8), {
      success: false,
      reason: "the child face arm's cut has no frame to stand in",
    });
  });
});
