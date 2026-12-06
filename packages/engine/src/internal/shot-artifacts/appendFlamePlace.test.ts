import type { IAutoMovieAffordance, IAutoMovieFlameCue } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendFlamePlace } from "./appendFlamePlace";
import type { FlameEmitterModel } from "./FlameEmitterModel";

const FRAME: IAutoMovieAffordance["frame"] = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const WICK: IAutoMovieAffordance = { id: "wick", kind: "socket", extent: null, frame: FRAME };
const CANDLE: FlameEmitterModel = { id: "candle", affordances: [WICK] };
const CUE: IAutoMovieFlameCue = {
  id: "f",
  node: "n",
  emitter: "wick",
  seed: 0,
  size: { kind: "ember", radius: 0.01 },
};

function place(
  cue: IAutoMovieFlameCue,
  staged: ReadonlyMap<string, string>,
  models?: readonly FlameEmitterModel[],
): string[][] {
  const out = new AutoMovieEngineViolationCollector();
  appendFlamePlace(
    cue,
    "$f",
    staged,
    models && new Map(models.map((model): [string, FlameEmitterModel] => [model.id, model])),
    out,
  );
  return out.items.map(({ path, expected }) => [path, expected]);
}

describe("appendFlamePlace", (): void => {
  test("a staged node with a registered fixed emitter passes", (): void => {
    assert.deepEqual(place(CUE, new Map([["n", "candle"]]), [CANDLE]), []);
  });

  test("an unstaged node is refused before the registry is read", (): void => {
    assert.deepEqual(place(CUE, new Map(), [CANDLE]), [["$f.node", "must name a staged prop node"]]);
  });

  test("without the registry a staged node passes", (): void => {
    assert.deepEqual(place({ ...CUE, emitter: "none" }, new Map([["n", "candle"]])), []);
  });

  test("an unregistered model is refused", (): void => {
    assert.deepEqual(place(CUE, new Map([["n", "lamp"]]), [CANDLE]), [
      ["$f.node", "must name a prop with a registered model"],
    ]);
  });

  test("a missing or riding emitter is refused", (): void => {
    const staged = new Map([["n", "candle"]]);
    const expected = [["$f.emitter", "must name a fixed affordance of the prop model"]];
    assert.deepEqual(place({ ...CUE, emitter: "none" }, staged, [CANDLE]), expected);
    const riding: FlameEmitterModel = {
      id: "candle",
      affordances: [{ ...WICK, rides: "hand" }],
    };
    assert.deepEqual(place(CUE, staged, [riding]), expected);
  });
});
