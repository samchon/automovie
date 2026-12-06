import type { IAutoMovieFlameCue, IAutoMoviePracticalLightBinding } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendFlameLight } from "./appendFlameLight";
import type { IAppendFlameLightContext } from "./IAppendFlameLightContext";

const CUE: IAutoMovieFlameCue = {
  id: "f",
  node: "n",
  emitter: "wick",
  seed: 0,
  size: { kind: "ember", radius: 0.01 },
  light: "glow",
  on: { start: 0, end: 1 },
};
const BINDING: IAutoMoviePracticalLightBinding = {
  id: "glow",
  light: "l",
  prop: "n",
  emitter: "wick",
  on: { start: 0, end: 1 },
};

function light(
  cue: IAutoMovieFlameCue,
  context: Partial<IAppendFlameLightContext> = {},
): string[][] {
  const out = new AutoMovieEngineViolationCollector();
  appendFlameLight(
    cue,
    cue.light!,
    "$f",
    { bindings: undefined, lights: undefined, bound: new Set(), ...context },
    out,
  );
  return out.items.map(({ path, expected }) => [path, expected]);
}

describe("appendFlameLight", (): void => {
  test("a binding on the cue's node, emitter and interval passes and is marked bound", (): void => {
    const bound: Set<string> = new Set();
    assert.deepEqual(light(CUE, { bindings: new Map([["glow", BINDING]]), bound }), []);
    assert.deepEqual([...bound], ["glow"]);
  });

  test("an unknown binding is refused when the bindings are held", (): void => {
    assert.deepEqual(light(CUE, { bindings: new Map() }), [
      ["$f.light", "must name a practical light binding of the shot"],
    ]);
  });

  test("a binding on another node or emitter is refused", (): void => {
    const expected = [["$f.light", "must name a binding on the flame's own node and emitter"]];
    assert.deepEqual(light(CUE, { bindings: new Map([["glow", { ...BINDING, prop: "m" }]]) }), expected);
    assert.deepEqual(light(CUE, { bindings: new Map([["glow", { ...BINDING, emitter: "x" }]]) }), expected);
  });

  test("a binding burning over another interval is refused at the cue's on", (): void => {
    const expected = [["$f.on", "a flame and the light it motivates must burn over the same interval"]];
    const bindings = new Map([["glow", { ...BINDING, on: { start: 0, end: 2 } }]]);
    assert.deepEqual(light(CUE, { bindings }), expected);
    const unbounded = new Map([["glow", { ...BINDING, on: undefined }]]);
    assert.deepEqual(light(CUE, { bindings: unbounded }), expected);
    assert.deepEqual(light({ ...CUE, on: undefined }, { bindings: unbounded }), []);
  });

  test("with light clips held, the light must name one", (): void => {
    assert.deepEqual(light(CUE, { lights: new Set(["other"]) }), [
      ["$f.light", "must name a light clip of the shot"],
    ]);
    assert.deepEqual(light(CUE, { lights: new Set(["glow"]) }), []);
  });

  test("a light already named by an earlier cue is refused", (): void => {
    assert.deepEqual(light(CUE, { bound: new Set(["glow"]) }), [
      ["$f.light", "a binding may be named by one flame only"],
    ]);
  });
});
