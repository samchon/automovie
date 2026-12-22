import { nclose } from "@automovie/config";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanLayer } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISpokenLine } from "../human-speech/ISpokenLine";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import { prepareHumanLayers } from "./prepareHumanLayers";

const interval = { start: 0, end: 30 };

/** Two phrases of a second from the tenth and the twelfth, with an accent in each. */
function line(end: number = 13): ISpokenLine {
  return { performer: "a", start: 10, end, path: ["speech", 0], speech: {
    line: "line", fps: 100,
    ranges: [
      { viseme: "aa", startFrame: 0, endFrame: 100 },
      { viseme: "sil", startFrame: 100, endFrame: 200 },
      { viseme: "O", startFrame: 200, endFrame: 300 },
    ],
    words: [
      { text: "one", startFrame: 0, endFrame: 100, stress: { frame: 40, strength: 1 } },
      { text: "two", startFrame: 200, endFrame: 300, stress: { frame: 250, strength: 0.5 } },
    ],
    phrases: [
      { startFrame: 0, endFrame: 100, ending: "falling" },
      { startFrame: 200, endFrame: 300, ending: "rising" },
    ],
  } };
}

function prepare(
  layers: readonly (IAutoMovieMotionHumanLayer | ILayerSpan)[],
  lines: readonly ISpokenLine[] = [line()],
): ReturnType<typeof prepareHumanLayers> {
  return prepareHumanLayers({ performer: "a", lines, led: [], seen: () => null, interval,
    layers: layers.map((layer, index) => "layer" in layer && "onsets" in layer ? { ...layer, index }
      : { index, layer: layer as IAutoMovieMotionHumanLayer, ...interval, fade: 0, onsets: [] }) });
}

function build(...props: Parameters<typeof prepare>): readonly IHumanLayer[] {
  const built = prepare(...props);
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  return built.value;
}

function flexion(layer: IHumanLayer, second: number, bone: AutoMovieHumanoidBone): number {
  return layer.at(second).joints.find((joint) => joint.bone === bone)?.flexion ?? 0;
}

describe("speechCadence", () => {
  test("the head is lowest at an accent, and follows the ending of a phrase", () => {
    const [layer] = build([{ type: "speechCadence", headScale: 4 }]);
    const nod = (second: number): number => flexion(layer!, second, "head") + flexion(layer!, second, "neck");
    for (const [second, degrees] of [[10.1, 0], [10.4, 4], [11, 4], [11.7, 0], [12.5, 2], [13, -4], [13.7, 0]] as const)
      assert.ok(nclose(nod(second), degrees, 1e-9), `${second}: ${nod(second)}`);
    for (let i = -20; i <= 20; ++i) if (i) assert.ok(nod(10.4 + i / 100) < nod(10.4));
    assert.equal(flexion(layer!, 10.4, "head"), flexion(layer!, 10.4, "neck"));
    assert.equal(flexion(layer!, 10, "chest"), 0);
  });

  test("a cut line ends without the turn that its phrase would have ended in", () => {
    const [layer] = build([{ type: "speechCadence", headScale: 4 }], [line(10.9)]);
    assert.ok(nclose(flexion(layer!, 10.4, "head"), 2, 1e-9));
    for (const second of [10.8, 11, 12.5, 13]) assert.ok(nclose(flexion(layer!, second, "head"), 0, 1e-9));
  });

  test("a movement that the window does not hold is left out whole", () => {
    const [layer] = build([{ index: 0, layer: { type: "speechCadence", headScale: 4 }, start: 10.3, end: 30, fade: 0, onsets: [] }]);
    assert.equal(flexion(layer!, 10.4, "head"), 0);
    assert.ok(nclose(flexion(layer!, 11, "head"), 2, 1e-9));
  });

  test("the breath goes in before a phrase and out over it, and the tidal breath gives way", () => {
    const [tidal, spoken] = build([{ type: "breath" }, { type: "speechCadence", breathCoupling: true }]);
    const air = (layer: IHumanLayer | undefined, second: number): number => -flexion(layer!, second, "chest") / 1.5;
    for (const [second, depth] of [[9.5, 0], [10, 1], [11, 0], [11.5, 0], [12, 1], [13, 0]] as const)
      assert.ok(nclose(air(spoken, second), depth, 1e-9), `${second}: ${air(spoken, second)}`);
    for (let i = 1; i <= 100; ++i) for (const from of [10, 12])
      assert.ok(air(spoken, from + i / 100) <= air(spoken, from + (i - 1) / 100) + 1e-12);
    // The breath before the line takes the time that is left, and the next one follows the line.
    assert.ok(nclose(air(tidal, 4 + 0.42 * 5.55), 1, 1e-9));
    for (const second of [9.55, 10, 11.7, 13]) assert.ok(nclose(air(tidal, second), 0, 1e-9));
    assert.ok(nclose(air(tidal, 13 + 1.68), 1, 1e-9));
    // An uncoupled cadence leaves the breath alone.
    const [alone] = build([{ type: "breath" }, { type: "speechCadence", headScale: 4 }]);
    assert.ok(nclose(air(alone, 8 + 1.68), 1, 1e-9));
  });

  test("a hard bout deepens the breath a line takes", () => {
    const [, spoken] = build([{ type: "breath", exertion: [{ start: 0, end: 30, level: 1 }] }, { type: "speechCadence", breathCoupling: true }]);
    // The bout has driven the breath for 9.55 of the 60 seconds of its rise.
    const missing: number = 1 - 9.55 / 60;
    assert.ok(nclose(-flexion(spoken!, 10, "chest") / 1.5, 1 + 4 * (1 - missing * missing * missing), 1e-9));
  });

  test("somebody who says nothing moves nothing, and two cadences do not follow one voice", () => {
    assert.deepEqual(build([{ type: "speechCadence", headScale: 4, breathCoupling: true }], []), []);
    const both = prepare([{ type: "speechCadence", headScale: 4 }, { type: "speechCadence", browScale: 0.2 }]);
    assert.equal(both.success ? null : both.errors[0]!.kind, "conflict");
  });
});
