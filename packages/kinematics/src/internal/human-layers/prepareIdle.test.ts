import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanLayer, IAutoMovieMotionHumanPosturalMood as Mood } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import { prepareHumanLayers } from "./prepareHumanLayers";

const interval = { start: 0, end: 300 };

function span(layer: IAutoMovieMotionHumanLayer, rest: Partial<ILayerSpan> = {}): ILayerSpan {
  return { index: 0, layer, ...interval, fade: 0, onsets: [], ...rest };
}

function build(layers: readonly ILayerSpan[], seed?: number, mood?: Mood): readonly IHumanLayer[] {
  const built = prepareHumanLayers({ performer: "a", seed, mood, layers, led: [], seen: () => null, interval });
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  return built.value;
}

function refused(layer: ILayerSpan, seed?: number): string {
  const built = prepareHumanLayers({ performer: "a", seed, layers: [layer], led: [], seen: () => null, interval });
  if (built.success) assert.fail("The layer was admitted.");
  return built.errors[0]!.kind;
}

/** Read a value every fiftieth of a second. */
function series(read: (second: number) => number, end: number = interval.end): number[] {
  return Array.from({ length: Math.floor(50 * end) + 1 }, (_, i) => read(i / 50));
}

function crossings(values: readonly number[]): number {
  return values.filter((value, i) => i > 0 && value > 0 !== values[i - 1]! > 0).length;
}

function angle(layer: IHumanLayer, second: number, bone: IHumanLayer.IJoint["bone"]): IHumanLayer.IJoint {
  return layer.at(second).joints.find((joint) => joint.bone === bone)!;
}

describe("idle", () => {
  function idle(layer: Omit<Extract<IAutoMovieMotionHumanLayer, { type: "idle" }>, "type">, seed: number = 4): IHumanLayer {
    return build([span({ type: "idle", ...layer })], seed)[0]!;
  }

  test("the pelvis drifts to and fro at the stated rate, inside its reach and never fast", () => {
    const layer = idle({ sway: { rate: 6, forward: 0.02, sideways: 0.01 } });
    const ahead = series((at) => layer.at(at).pelvis.z);
    const across = series((at) => layer.at(at).pelvis.x);
    assert.ok(Math.max(...ahead) > 0.015 && Math.max(...ahead) <= 0.02 && Math.min(...ahead) >= -0.02);
    assert.ok(Math.max(...across) <= 0.01 && Math.min(...across) >= -0.01);
    // Thirty drifts to and fro cross the middle about sixty times in five minutes.
    assert.ok(crossings(ahead) >= 48 && crossings(ahead) <= 72, String(crossings(ahead)));
    for (const [i, value] of ahead.entries()) if (i) assert.ok(Math.abs(value - ahead[i - 1]!) * 50 < 0.035);
    assert.notDeepEqual(ahead.map((value) => value / 2), across);
    assert.equal(layer.at(10).load, undefined);
    assert.equal(layer.yields, true);
  });

  test("the weight passes from foot to foot, and rests there between two changes", () => {
    const layer = idle({ weightShift: { rate: 4, amplitude: 0.3 } });
    const load = series((at) => layer.at(at).load!);
    assert.equal(load[0], 0.5);
    assert.ok(Math.max(...load) <= 0.8 && Math.min(...load) >= 0.2);
    const changes: number = crossings(load.map((value) => value - 0.5));
    assert.ok(changes >= 15 && changes <= 25, String(changes));
    const still: number = load.filter((value, i) => i > 0 && value === load[i - 1]).length / load.length;
    assert.ok(still > 0.8, String(still));
  });

  test("the head and the fingers move by no more than their amplitude, one finger at a time", () => {
    const layer = idle({ headDrift: { rate: 10, amplitude: 4 }, fingers: { rate: 30, amplitude: 6 } });
    let turned: number = 0;
    let bent: number = 0;
    for (let i = 0; i <= 3000; ++i) {
      const { joints } = layer.at(i / 10);
      const [neck, head] = (["neck", "head"] as const).map((bone) => joints.find((joint) => joint.bone === bone)!);
      assert.deepEqual({ ...neck, bone: "head" }, head);
      turned = Math.max(turned, 2 * Math.hypot(head!.flexion, head!.abduction, head!.twist));
      const middle = joints.find(({ bone }) => bone === "leftMiddleIntermediate")!;
      const tip = joints.find(({ bone }) => bone === "leftMiddleDistal")!;
      assert.ok(nclose(tip.flexion, middle.flexion * 2 / 3, 1e-9));
      bent = Math.max(bent, ...joints.map(({ bone, flexion }) => /Proximal/.test(bone) ? Math.abs(flexion) : 0));
    }
    assert.ok(turned > 2 && turned <= 4 + 1e-9);
    assert.ok(bent > 3 && bent <= 6 + 1e-9);
    // Between two keys only one finger is on its way.
    for (const [i, at] of layer.keys.entries()) if (i) {
      const from = layer.at(layer.keys[i - 1]!).joints, to = layer.at(at).joints;
      const moved = to.filter(({ bone, flexion }, j) => /Proximal/.test(bone) && Math.abs(flexion - from[j]!.flexion) > 1e-9);
      assert.ok(moved.length <= 1, moved.map(({ bone }) => bone).join(" "));
    }
  });

  test("a gaze that nothing leads jumps from point to point within its reach", () => {
    const layer = idle({ allowGazeDrift: 12 });
    const twist = series((at) => angle(layer, at, "leftEye").twist);
    const flexion = series((at) => angle(layer, at, "leftEye").flexion);
    assert.ok(twist.every((value, i) => Math.hypot(value, flexion[i]!) <= 12 + 1e-9));
    assert.ok(Math.max(...twist) > 6 && Math.min(...twist) < -6);
    const still: number = twist.filter((value, i) => i > 0 && value === twist[i - 1]).length / twist.length;
    assert.ok(still > 0.9);
    assert.deepEqual({ ...angle(layer, 50, "leftEye"), bone: "rightEye" }, angle(layer, 50, "rightEye"));
  });

  test("the same seed repeats the unrest and a performer without one is refused", () => {
    const layer = { sway: { rate: 5, forward: 0.01, sideways: 0.01 } };
    assert.deepEqual(idle(layer).at(77), idle(layer).at(77));
    assert.notDeepEqual(idle(layer, 5).at(77), idle(layer).at(77));
    assert.equal(refused(span({ type: "idle", ...layer })), "reference");
    assert.equal(refused(span({ type: "idle", ...layer }, { end: 20 }), 4), "timing");
  });
});

describe("eyes", () => {
  test("a fixed gaze drifts between the measured speeds of a held and a free head", () => {
    const [layer] = build([span({ type: "eyes", fixationScan: "still" })], 9);
    const twist = series((at) => angle(layer!, at, "leftEye").twist);
    const flexion = series((at) => angle(layer!, at, "leftEye").flexion);
    let way: number = 0;
    for (let i = 1; i < twist.length; ++i) way += Math.hypot(twist[i]! - twist[i - 1]!, flexion[i]! - flexion[i - 1]!);
    const minutes: number = 60 * way / interval.end;
    assert.ok(minutes >= 51 && minutes <= 94, `${minutes} minutes of arc a second`);
    assert.ok(Math.max(...twist.map(Math.abs)) < 0.6);
  });

  test("a look around a place inspects points about it", () => {
    const [layer] = build([span({ type: "eyes", fixationScan: "environment" })], 9);
    const twist = series((at) => angle(layer!, at, "leftEye").twist);
    assert.ok(Math.max(...twist) > 1.5 && Math.max(...twist.map(Math.abs)) < 3.1);
    assert.ok(layer!.keys.length > 2 * 300 / 1.6 && layer!.keys.length < 2 * 300 / 0.4);
  });

  test("a look over a face goes to its features while it watches one, and only drifts otherwise", () => {
    const layers: readonly ILayerSpan[] = [span({ type: "eyes", fixationScan: "faceTriangle" })];
    const watched: string[] = [];
    const built = prepareHumanLayers({ performer: "a", seed: 9, layers, interval, led: [{ start: 20, end: 60, watched: "b" }],
      seen: (performer, other) => { watched.push(`${performer} ${other}`); return [[0, -3], [0, 3], [4, 0]]; } });
    if (!built.success) assert.fail(JSON.stringify(built.errors));
    const twist = series((at) => angle(built.value[0]!, at, "leftEye").twist);
    const within = (from: number, to: number): readonly number[] => twist.slice(50 * from, 50 * to);
    assert.ok(Math.max(...within(20, 60)) > 2.4 && Math.min(...within(20, 60)) < -2.4);
    for (const rest of [within(0, 20), within(61, 300)]) assert.ok(Math.max(...rest.map(Math.abs)) < 0.6 + 1e-9);
    assert.deepEqual([...new Set(watched)], ["a b"]);
  });

  test("a face so near that the eyes cannot reach its features is scanned within ten and twelve degrees", () => {
    for (let seed = 0; seed < 40; ++seed) {
      const built = prepareHumanLayers({ performer: "a", seed, interval, led: [{ start: 0, end: 300, watched: "b" }],
        layers: [span({ type: "eyes", fixationScan: "faceTriangle" })], seen: () => [[0, -25], [0, 25], [30, 5]] });
      if (!built.success) assert.fail(JSON.stringify(built.errors));
      const [layer] = built.value;
      const looks: readonly IHumanLayer.IJoint[] = layer!.keys.map((at) => angle(layer!, at, "leftEye"));
      assert.ok(looks.every(({ twist, flexion }) => Math.abs(twist) <= 10 && Math.abs(flexion) <= 12));
      assert.ok(looks.some(({ twist }) => twist > 8) && looks.some(({ flexion }) => flexion > 10));
      // The way to the mouth keeps its direction.
      assert.ok(looks.some(({ twist, flexion }) => flexion > 10 && Math.abs(twist / flexion - 1 / 6) < 0.12));
    }
  });

  test("eyes that only blink move nothing, and a gaze without a seed or a fade is refused", () => {
    assert.deepEqual(build([span({ type: "eyes", blinkRate: 12 })], 9), []);
    assert.equal(refused(span({ type: "eyes", fixationScan: "still" })), "reference");
    assert.equal(refused(span({ type: "eyes", fixationScan: "still" }, { start: 3 }), 9), "timing");
  });
});

describe("carriage", () => {
  const dejected: Mood = { pelvis: -3, thorax: 12, shoulderProtraction: 6, shoulderElevation: -4, head: 10, blend: 2 };

  test("the style's mood stands from its blend to the end and a layer's mood adds to it", () => {
    const [style, layer] = build([span({ type: "posturalMood", mood: { head: 5 } }, { start: 10, end: 20, fade: 1 })], undefined, dejected);
    assert.ok(style!.at(0).joints.every(({ flexion, abduction }) => flexion === 0 && abduction === 0));
    assert.ok(nclose(angle(style!, 1, "head").flexion, 5, 1e-9));
    assert.deepEqual(style!.at(300).joints, [
      { bone: "hips", flexion: -3, abduction: 0, twist: 0 },
      { bone: "chest", flexion: 6, abduction: 0, twist: 0 }, { bone: "upperChest", flexion: 6, abduction: 0, twist: 0 },
      { bone: "leftShoulder", flexion: 6, abduction: -4, twist: 0 }, { bone: "rightShoulder", flexion: 6, abduction: -4, twist: 0 },
      { bone: "head", flexion: 10, abduction: 0, twist: 0 },
    ]);
    assert.equal(angle(layer!, 15, "head").flexion, 5);
    assert.equal(angle(layer!, 9, "head").flexion, 0);
    assert.ok(nclose(angle(layer!, 19.5, "head").flexion, 2.5, 1e-9));
  });

  test("a carriage that leans nowhere adds no layer to the body", () => {
    assert.deepEqual(build([], undefined, { stanceWidth: 1.1, cadence: 0.9, facialTension: 0.5 }), []);
  });

  test("refuses a carriage that would step on or off", () => {
    assert.equal(refused(span({ type: "posturalMood", mood: { head: 5 } }, { start: 10 })), "timing");
    assert.equal(refused(span({ type: "posturalMood", mood: { head: 5, blend: 2 } }, { start: 10, end: 20 })), "timing");
    assert.equal(build([span({ type: "posturalMood", mood: { head: 5, blend: 2 } }, { start: 10 })]).length, 1);
  });
});
