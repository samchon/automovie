import type { IAutoMovieResolvedFrame, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { drawTurningChain } from "../test/drawTurningChain";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackReader } from "./ITrackReader";
import { boundNumber } from "./boundNumber";
import { halveMeasure } from "./halveMeasure";
import { sourceTrack } from "./sourceTrack";
import { spanTrack } from "./spanTrack";

const WORLD: IAutoMovieResolvedFrame = {
  type: "fixed", body: -1, link: -1, site: -1,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const between = { from: WORLD, to: WORLD } as const;

function drawing(seed: number): () => number {
  let state: number = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** A wheel about `+Y` whose rim moves along +Y while it turns by `turn` radians per second. */
function wheel(turn: number, radius: number, lean: number = 0): ITrack {
  const { cos, sin } = AutoMovieGeometryMath;
  const read = (second: number): ITrackEnd => {
    const [c, s] = [cos(turn * second), sin(turn * second)];
    const [u, v] = [cos(lean), sin(lean)];
    // Its first axis leans out of the plane of the wheel by `lean`.
    return {
      place: Float64Array.of(radius * c, 0, -radius * s),
      placeRate: Float64Array.of(-radius * turn * s, 0, -radius * turn * c),
      axes: Float64Array.of(u * c, v, -u * s, -v * c, u, v * s, s, 0, c),
      axesRate: Float64Array.of(-u * turn * s, 0, -u * turn * c, v * turn * s, 0, v * turn * c, turn * c, 0, -turn * s),
    };
  };
  const rates: Float64Array = Float64Array.of(turn, turn ** 2, turn ** 2 * turn, turn ** 2 * turn ** 2);
  return {
    cuts: [], read,
    span: (start, end) => spanTrack(read(start), read(end), end - start, { place: rates.map((one) => one * radius), axes: rates }),
  };
}

const known = (spans: readonly IMeasureSpan[]) =>
  spans.map(({ interval, value }) => {
    if (value.type === "open") throw new Error(value.missing);
    return { ...interval, ...value };
  });

describe("The measures of two frames", (): void => {
  const readers: Readonly<Record<string, ITrackReader>> = {
    distance: { type: "distance", ...between, along: null },
    along: { type: "distance", ...between, along: { x: 0.6, y: 0, z: -0.8 } },
    angle: { type: "angle", ...between, axisA: X, axisB: { x: 0, y: 0.6, z: 0.8 }, about: null },
    signed: { type: "angle", ...between, axisA: X, axisB: { x: 0, y: 0.6, z: 0.8 }, about: Y },
    turn: { type: "direction", ...between, direction: "turnX", surfaces: -1 },
    speed: { type: "speed", ...between, turning: false, want: X },
  };

  test("a range holds every value between its ends, on chains of any size", (): void => {
    const draw = drawing(3);
    for (let run: number = 0; run < 6; ++run) {
      const size: number = AutoMovieGeometryMath.pow(10, 4 * draw() - 2);
      const chain = drawTurningChain(draw, 1 + Math.floor(5 * draw()), size);
      const track: ITrack = { cuts: [], read: (second) => chain.read(second), span: chain.span };
      for (const [name, reader] of Object.entries(readers))
        for (const order of name === "turn" || name === "speed" ? ([0] as const) : ([0, 1] as const)) {
          const metric: boolean = name === "distance" || name === "along" || name === "speed";
          const source: IMeasureSource = sourceTrack(track, reader, order, "m", null, 0.0005);
          for (const { value, interval: { start, end } } of halveMeasure(source, { start: 0, end: 0.5 }, null, (metric ? 0.05 * size : 3) * (1 + order), 0.004)) {
            if (value.type === "open") continue;
            assert.equal(value.by, "proof");
            for (let share: number = 0.1; share < 1; share += 0.2) {
              const one = source.read(start + share * (end - start), "right");
              if (one.type === "open") continue;
              // A single reading of a turn does not know how often it went round.
              const whole: number = metric || order > 0 ? 0 : 360 * Math.round(((value.least + value.most) / 2 - one.first) / 360);
              const slack: number = 1e-7 * (metric ? size : 180);
              if (name === "turn" && Math.abs(value.first - one.first) > 180) continue;
              assert.ok(one.first + whole >= value.least - slack && one.first + whole <= value.most + slack, `${name} ${order} ${size}`);
            }
          }
        }
    }
  });

  test("the error of the cubic falls with the fourth power of the span", (): void => {
    const chain = drawTurningChain(drawing(5), 4, 1);
    const [whole, half] = [chain.span(0.2, 0.3), chain.span(0.2, 0.25)];
    assert.ok(whole.placeErrors[0] / half.placeErrors[0] >= 12);
    assert.ok(whole.axesErrors[0] / half.axesErrors[0] >= 12);
  });

  test("a wheel that turns by 1,000 degrees is read as 1,000", (): void => {
    const turn: number = (1000 * Math.PI) / 180;
    const reader: ITrackReader = { type: "angle", ...between, axisA: X, axisB: X, about: Y };
    const spans = known(halveMeasure(sourceTrack(wheel(turn, 0.4), reader, 0, "deg", null, 1e-3), { start: 0, end: 1 }, null, 1, 1e-3));
    assert.ok(Math.abs(spans.at(-1)!.last - 1000) < 1e-9);
    for (const [index, { first, start }] of spans.entries()) {
      assert.equal(start, spans[index - 1]?.end ?? 0);
      assert.ok(Math.abs(first - (spans[index - 1]?.last ?? 0)) < 1e-9);
    }
  });

  test("a point on a turning wheel has the speed radius times turn", (): void => {
    const track: ITrack = wheel(3, 0.4);
    const speed = sourceTrack(track, { type: "speed", ...between, turning: false, want: { x: 0, y: 0, z: 0 } }, 0, "m/s", null, 1e-3).read(0.7, "right");
    assert.ok(speed.type === "range" && Math.abs(speed.first - 1.2) < 1e-12);
    const rate = known(halveMeasure(sourceTrack(track, { type: "angle", ...between, axisA: X, axisB: X, about: Y }, 1, "deg/s", null, 1e-3), { start: 0, end: 1 }, null, 1, 1e-3));
    const wanted: number = (3 * 180) / Math.PI;
    assert.ok(rate.every(({ least, most }) => least <= wanted + 1e-9 && most >= wanted - 1e-9));
  });

  test("an axis that is parallel to the counted one has no signed angle", (): void => {
    const source = sourceTrack(wheel(3, 0.4, Math.PI / 2), { type: "angle", ...between, axisA: X, axisB: X, about: Y }, 0, "deg", null, 1e-3);
    const spans = halveMeasure(source, { start: 0, end: 0.1 }, null, 1, 0.01);
    assert.ok(spans.every(({ value }) => value.type === "open" && value.missing.length > 0));
  });

  test("a component of a turn goes on beyond half a turn", (): void => {
    const turn: number = (200 * Math.PI) / 180;
    const spans = known(halveMeasure(sourceTrack(wheel(turn, 0), { type: "direction", ...between, direction: "turnY", surfaces: -1 }, 0, "deg", null, 1e-3), { start: 0, end: 1 }, null, 2, 1e-3));
    assert.ok(Math.abs(spans.at(-1)!.last - 200) < 1e-6);
    assert.ok(spans.every(({ least, most, start, end }) => least <= 200 * start + 1e-6 && most >= 200 * end - 1e-6));
  });

  test("a movement that nothing bounds is answered by samples", (): void => {
    const track: ITrack = wheel(3, 0.4);
    const loose: ITrack = {
      ...track,
      span: (start, end) => {
        const span = track.span(start, end);
        return "type" in span ? span : { ...span, speed: Infinity, turning: Infinity, placeErrors: [Infinity, Infinity, Infinity], axesErrors: [Infinity, Infinity, Infinity] };
      },
    };
    const spans = known(halveMeasure(sourceTrack(loose, { type: "distance", ...between, along: X }, 0, "m", null, 1e-3), { start: 0, end: 1 }, null, 0.01, 1e-3));
    assert.ok(spans.length > 1 && spans.every(({ by }) => by === "samples"));
  });

  test("a question ends where its answer is known", (): void => {
    const source = sourceTrack(wheel(1, 0.4), { type: "distance", ...between, along: X }, 0, "m", null, 1e-3);
    const ask = (most: number) => halveMeasure(source, { start: 0, end: 1 }, { least: null, most: boundNumber(most), tolerance: 0 }, 1e-4, 1e-4);
    const far = ask(1);
    assert.ok(far.length === 1 && far[0]!.keeps === true);
    // The rim passes 0.3 m where the cosine of its angle is 0.75.
    const near = ask(0.3);
    const passed: number = near.find(({ keeps }) => keeps === true)!.interval.start;
    assert.ok(Math.abs(passed - AutoMovieGeometryMath.atan2(Math.sqrt(1 - 0.75 ** 2), 0.75)) <= 2e-4);
  });
});
