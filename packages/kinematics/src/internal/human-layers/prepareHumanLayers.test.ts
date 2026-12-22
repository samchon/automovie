import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBreath,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPulses as Pulses,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import { prepareHumanLayers } from "./prepareHumanLayers";

const interval = { start: 0, end: 120 };

function span(layer: IAutoMovieMotionHumanLayer, rest: Partial<ILayerSpan> = {}): ILayerSpan {
  return { index: 0, layer, ...interval, fade: 0, onsets: [], ...rest };
}

function build(layer: ILayerSpan, seed?: number): IHumanLayer {
  const built = prepareHumanLayers({ performer: "a", seed, layers: [layer], led: [], seen: () => null, interval });
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  return built.value[0]!;
}

function refused(layer: ILayerSpan, seed?: number): string {
  const built = prepareHumanLayers({ performer: "a", seed, layers: [layer], led: [], seen: () => null, interval });
  if (built.success) assert.fail("The layer was admitted.");
  return built.errors[0]!.kind;
}

function flexion(layer: IHumanLayer, second: number, bone: AutoMovieHumanoidBone = "chest"): number {
  return layer.at(second).joints.find((joint) => joint.bone === bone)!.flexion;
}

/** The film seconds at which each breath is deepest, with its depth in resting breaths. */
function breaths(layer: IHumanLayer): readonly { readonly at: number; readonly depth: number }[] {
  return layer.keys.slice(1, -1).map((at) => ({ at, depth: -flexion(layer, at) / 1.5 })).filter(({ depth }) => depth > 0.5);
}

/** Bound the jump of value and of slope between two close readings. */
function smooth(layer: IHumanLayer, from: number, to: number, slope: number, bend: number): void {
  const h: number = 1e-3;
  let last: number = flexion(layer, from);
  let speed: number = 0;
  for (let i = 1; from + i * h <= to; ++i) {
    const value: number = flexion(layer, from + i * h);
    const next: number = (value - last) / h;
    assert.ok(Math.abs(next) <= slope && Math.abs(next - speed) <= bend * h, `${from + i * h}: ${next} after ${speed}`);
    last = value;
    speed = next;
  }
}

describe("breath", () => {
  function breath(options: IAutoMovieMotionHumanBreath.IOptions, seed?: number): IHumanLayer {
    return build(span({ type: "breath", ...options }), seed);
  }

  test("a performer without a seed breathes at the adult mean from the first instant, and never sighs", () => {
    const layer = breath({});
    const peaks = breaths(layer);
    assert.equal(peaks.length, 30);
    for (const [i, { at, depth }] of peaks.entries()) assert.ok(nclose(at, 4 * i + 1.68, 1e-9) && nclose(depth, 1, 1e-9));
    const { joints, pelvis } = layer.at(1.68);
    assert.deepEqual(pelvis, { x: 0, y: 0, z: 0 });
    assert.deepEqual(joints.map(({ bone, flexion: f, abduction: a }) => [bone, Math.round(1e6 * f) / 1e6, Math.round(1e6 * a) / 1e6]), [
      ["spine", -0.5, 0], ["chest", -1.5, 0], ["upperChest", -1, 0], ["leftShoulder", 0, 1], ["rightShoulder", 0, 1],
    ]);
  });

  test("seeded performers breathe inside the adult band, each at their own rate, and sigh now and then", () => {
    const periods: Set<number> = new Set();
    let sighs: number = 0, count: number = 0;
    for (let seed = 0; seed < 60; ++seed) {
      const peaks = breaths(breath({}, seed));
      const period: number = peaks[2]!.at - peaks[1]!.at;
      periods.add(period);
      assert.ok(period >= 3 - 1e-9 && period <= 5 + 1e-9);
      count += peaks.length;
      for (const { depth } of peaks) {
        assert.ok(nclose(depth, 1, 1e-9) || nclose(depth, 2.5, 1e-9));
        if (depth > 2) ++sighs;
      }
    }
    assert.equal(periods.size, 60);
    // Two hours of breathing hold 24 sighs on average.
    assert.ok(sighs >= 10 && sighs <= 40, `${sighs} sighs in ${count} breaths`);
  });

  test("a bout quickens and deepens the breath and the recovery brings it back, without a step", () => {
    const layer = breath({ exertion: [{ start: 10, end: 80, level: 1, recovery: 20 }, { start: 10, end: 80, level: 0.5 }] });
    const peaks = breaths(layer);
    const hard = peaks.filter(({ at }) => at > 72 && at < 79);
    for (const { depth } of hard) assert.ok(nclose(depth, 5, 1e-9));
    assert.ok(nclose(hard[1]!.at - hard[0]!.at, 60 / 43, 1e-9));
    // The weaker bout recovers more slowly and leads the last breaths.
    assert.ok(peaks.at(-1)!.depth > 1 && peaks.at(-1)!.depth < 1.2);
    smooth(layer, 0, 120, 30, 260);
  });

  test("a child at a faster rate than hard exercise is not slowed by it", () => {
    const peaks = breaths(breath({ rate: 50, exertion: [{ end: 120, level: 1 }] }));
    assert.ok(nclose(peaks[1]!.at - peaks[0]!.at, 1.2, 1e-9));
  });

  test("refuses a bout that ends before it starts and a breath that steps in", () => {
    assert.equal(refused(span({ type: "breath", exertion: [{ start: 5, end: 5, level: 1 }] })), "timing");
    assert.equal(refused(span({ type: "breath" }, { start: 5 })), "timing");
    const faded = build(span({ type: "breath" }, { start: 5, end: 25, fade: 2 }));
    for (const at of [4.9, 5, 25, 25.1]) assert.ok(flexion(faded, at) === 0);
    assert.ok(breaths(faded).length >= 3);
  });
});

describe("affect", () => {
  const nod: Pulses.IPulse = {
    angles: [{ bone: "chest", x: 4 }, { bone: "leftShoulder", y: 2 }],
    pattern: { type: "keys", keys: [{ share: 0.5, value: 1 }] },
  };
  function display(pulse: Pulses.IPulse, rest: Partial<Pulses> = {}): Pulses {
    return { name: "nod", time: 0, duration: 2, amplitude: 1, pulses: [pulse], ...rest };
  }
  function affect(displays: readonly Pulses[], onsets: readonly number[], seed?: number, rest?: Partial<ILayerSpan>): IHumanLayer {
    return build(span({ type: "affect", displays }, { onsets, ...rest }), seed);
  }
  function train(pattern: Omit<Pulses.ITrain, "type">, rest: Partial<Pulses> = {}): Pulses {
    return display({ angles: [{ bone: "chest", x: 1 }], pattern: { type: "train", ...pattern } }, rest);
  }
  const beat: readonly Pulses.IBeatKey[] = [{ seconds: 0, value: 0 }, { seconds: 0.1, value: 1 }, { seconds: 0.25, value: 0 }];

  /** The highest value inside every stretch above a half. */
  function crests(layer: IHumanLayer, to: number): number[] {
    const found: number[] = [];
    let inside: boolean = false;
    for (let i = 0; i <= to * 1000; ++i) {
      const value: number = flexion(layer, i / 1000);
      if (value > 0.5 && !inside) found.push(0);
      inside = value > 0.5;
      if (inside) found.push(Math.max(found.pop()!, value));
    }
    return found;
  }

  test("a display rises from rest to its keys, scales its angles and leaves nothing behind", () => {
    const layer = affect([display(nod, { amplitude: 1.5 })], [3]);
    assert.equal(flexion(layer, 3), 0);
    assert.ok(nclose(flexion(layer, 3.5), 3, 1e-9));
    assert.ok(nclose(flexion(layer, 4), 6, 1e-9));
    assert.ok(nclose(layer.at(4).joints[1]!.abduction, 3, 1e-9));
    assert.equal(flexion(layer, 5), 0);
    assert.deepEqual(layer.keys, [0, 3, 4, 5, 120]);
    smooth(layer, 2, 6, 12, 40);
  });

  test("displays that overlap add up", () => {
    const layer = affect([display(nod), display(nod)], [3, 3.5]);
    assert.ok(nclose(flexion(layer, 4), 6, 1e-9));
  });

  test("a train repeats its beat while a whole one fits, as large as its sizes say", () => {
    assert.deepEqual(crests(affect([train({ interval: 0.25, beat })], [0]), 3).length, 8);
    assert.deepEqual(crests(affect([train({ interval: 0.25, beat }, { duration: 1.99 })], [0]), 3).length, 7);
    const sized = crests(affect([train({ interval: 0.5, beat, first: 1, sizes: [1, 2, 0.8] })], [0]), 3);
    assert.deepEqual(sized.map((size) => Math.round(size * 1e6) / 1e6), [1, 2, 0.8]);
  });

  test("a beat takes over from an unfinished one without a jump", () => {
    const long: readonly Pulses.IBeatKey[] = [{ seconds: 0, value: 0 }, { seconds: 0.2, value: 1 }, { seconds: 0.6, value: 0 }];
    const layer = affect([train({ interval: 0.3, beat: long })], [0]);
    smooth(layer, 0, 2.1, 10, 160);
    assert.ok(Math.abs(flexion(layer, 1.999)) < 1e-3);
    // The next beat rises again before the value has come to rest.
    assert.ok(flexion(layer, 0.32) > 0.5 && flexion(layer, 0.5) > flexion(layer, 0.38));
  });

  test("the envelope lets the beats grow and fade, and the amplitude quickens a train within its range", () => {
    const grown = crests(affect([train({ interval: 0.4, beat, envelope: { rise: 0.5, fall: 0.5 } }, { duration: 4 })], [0]), 4);
    assert.ok(grown[0]! < grown[1]! && grown.at(-1)! < Math.max(...grown));
    const quick = affect([train({ interval: 0.5, beat, quickens: { minimum: 0.5, maximum: 2 } }, { amplitude: 4 })], [0]);
    assert.equal(crests(quick, 3).length, 8);
  });

  test("irregular beats are drawn from the seed and repeat under one key", () => {
    const uneven = [train({ interval: 0.4, beat, spread: 0.5 }, { duration: 10, seed: "sob" })];
    const layer = affect(uneven, [0], 5);
    assert.deepEqual(affect(uneven, [0], 5).keys, layer.keys);
    assert.notDeepEqual(affect(uneven, [0], 6).keys, layer.keys);
    const starts: number[] = layer.keys.filter((_, i) => i % 3 === 0).slice(1, 12);
    const gaps: Set<number> = new Set(starts.map((at, i) => Math.round(1e6 * (at - (starts[i - 1] ?? 0)))));
    assert.ok(gaps.size > 3);
    assert.equal(refused(span({ type: "affect", displays: uneven }, { onsets: [0] })), "parameter");
  });

  test("refuses what would leap, run past the display or be cut by the window", () => {
    function keys(...list: readonly Pulses.IKey[]): Pulses {
      return display({ angles: nod.angles, pattern: { type: "keys", keys: list } });
    }
    for (const bad of [
      keys(), keys({ value: 1 }), keys({ share: 1, value: 1 }), keys({ seconds: 3, value: 0 }),
      keys({ share: 0.5, value: 1 }, { share: 0.4, value: 0 }),
      train({ interval: 0.5, beat: [{ seconds: 0, value: 1 }, { seconds: 0.2, value: 0 }] }),
      train({ interval: 0.2, beat: [{ seconds: 0.2, value: 1 }] }),
    ]) assert.equal(refused(span({ type: "affect", displays: [bad] }, { onsets: [1] })), "parameter");
    assert.equal(refused(span({ type: "affect", displays: [display(nod)] }, { onsets: [4], end: 5 })), "timing");
    assert.equal(flexion(affect([display(nod)], [4], undefined, { end: 5, fade: 1 }), 5), 0);
  });
});
