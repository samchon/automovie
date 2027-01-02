import { nclose } from "@automovie/config";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { provePairs } from "./provePairs";

type Asked = AutoMoviePhysicsClearanceProof.IAsked;

const RADIUS: number = 0.5;
const GAP: number = 0.1;
const PAIR = { a: 1, b: 0 } as const;

/** How balls move over a resting one at the origin. */
interface IBalls {
  readonly count: number;

  /** Greatest speed in metres per second, and acceleration. */
  readonly speed: number;
  readonly bend: number;

  /** Metres from the resting ball along `+X`, and between the surfaces along `+Y`. */
  readonly at: (ball: number, second: number) => readonly [x: number, distance: number];
}

function moving({ count, speed, bend, at }: IBalls) {
  const identity = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: Array.from({ length: count + 1 }, (_, i) => ({
      parent: -1,
      line: null,
      solids: [{ kind: "sphere" as const, id: `ball${i}`, material: "stone", radius: RADIUS, transform: identity }],
    })),
  });
  assert.ok(prepared.success);
  const prove: AutoMoviePhysicsClearanceProof.Prove = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
  const asks: { readonly asked: Asked; readonly seconds: number[] }[] = [];
  const motion = {
    place: ([second]: Float64Array, out: Float64Array): void => {
      asks.at(-1)!.seconds.push(second!);
      out.fill(0);
      out[6] = 1;
      for (let i: number = 0; i < count; ++i) {
        const [x, distance] = at(i, second!);
        out.set([x, 2 * RADIUS + distance, 0, 0, 0, 0, 1], 7 * (i + 1));
      }
    },
    vary: ([from]: Float64Array, [to]: Float64Array, out: Float64Array): void => {
      out.fill(0);
      for (let i: number = 1; i <= count; ++i) out[3 * i] = speed * (to! - from!);
    },
    bend: (_from: number, _to: number, out: Float64Array): void => {
      out.fill(0);
      for (let i: number = 1; i <= count; ++i) out.set([speed, bend], 4 * i);
    },
  };
  const ask: AutoMoviePhysicsClearanceProof.Prove = (asked) => {
    asks.push({ asked, seconds: [] });
    return prove(asked);
  };
  return { ask, asks, motion };
}

/** Balls that pass at 20 m/s, each at its own time and with its own least distance. */
const passing = (balls: readonly { readonly at: number; readonly distance: number }[]) =>
  moving({
    count: balls.length,
    speed: 20,
    bend: 0,
    at: (i, second) => [20 * (second - balls[i]!.at), balls[i]!.distance],
  });

const props = {
  pairs: [PAIR],
  interval: { start: 0, end: 1 },
  gap: GAP,
  slacks: [1e-3, 1e-5],
  resolution: 1e-3,
} as const;

/** The finer proof over the whole time, as it is without what the first one told. */
const finer = (ask: AutoMoviePhysicsClearanceProof.Prove, motion: ReturnType<typeof moving>["motion"]) =>
  ask({
    ...motion,
    pairs: [{ type: "apart", ...PAIR, gap: GAP + 2e-5 }],
    domain: [{ from: 0, to: 1 }],
    slack: 1e-5,
    resolution: Float64Array.of(1e-3),
    until: "whole",
    most: 5024,
  }).value[0]!;

/**
 * A ball hovers 2.5 mm above the gap and comes 2 mm nearer for 40 ms. The first proof can show the
 * gap and 2 mm, so it leaves that time alone.
 */
test("a finer proof goes only where the first one left the gap open", (): void => {
  const near = (second: number): number => {
    const u: number = (second - 1 / 3) / 0.02;
    return u > -1 && u < 1 ? (1 - u * u) * (1 - u * u) : 0;
  };
  const { ask, asks, motion } = moving({
    count: 1,
    // The rates of `(1 - u^2)^2` are at most 1.54 and 8.
    speed: 2e-3 * 1.54 / 0.02,
    bend: 2e-3 * 8 / 0.02 / 0.02,
    at: (_, second) => [0, GAP + 2.5e-3 - 2e-3 * near(second)],
  });
  const { least, rest } = provePairs({ ...props, ...motion, ask });
  assert.deepEqual(rest, []);
  assert.equal(asks.length, 2);
  assert.ok(least >= GAP && least <= GAP + 5e-4 + 1e-9, `${least}`);

  const { from, to } = asks[1]!.asked.domain[0]!;
  assert.ok(from < 1 / 3 && to > 1 / 3 && to - from < 0.08, `${from} to ${to}`);
  assert.ok(asks[1]!.seconds.every((second) => second >= from && second <= to));

  assert.equal(finer(ask, motion).type, "clear");
  const [, spans, whole] = asks.map(({ seconds }) => seconds.length);
  assert.ok(2 * spans! <= whole!, `${spans} poses in the span, ${whole} in the whole time`);
});

test("a breach that only the finer proof finds is the one of a proof over the whole time", (): void => {
  const { ask, asks, motion } = passing([{ at: 0.3141, distance: GAP - 1e-6 }]);
  const { rest: [found, ...others] } = provePairs({ ...props, ...motion, ask });
  assert.ok(found !== undefined && others.length === 0);
  assert.equal(asks.length, 2);
  const deepest = (answer: AutoMoviePhysicsClearanceProof.IAnswer) =>
    answer.spans.flatMap(({ worst }) => worst ?? []).sort((a, b) => a.distance - b.distance)[0]!;
  const [one, other] = [deepest(found.answer), deepest(finer(ask, motion))];
  assert.ok(one.distance < GAP && one.distance >= GAP - 1e-6 - 1e-12);
  // Both may stop within their slack of 10 micrometres, where the ball is within 5 mm of the nearest place.
  assert.ok(nclose(one.distance, other.distance, 1e-5));
  assert.ok(nclose(one.at[0]!, other.at[0]!, 5e-4));
});

test("each pair is asked again over its own spans", (): void => {
  const { ask, asks, motion } = passing([
    { at: 0.25, distance: GAP + 5e-4 }, { at: 0.75, distance: GAP + 5e-4 }, { at: 0.5, distance: 1 },
  ]);
  const pairs = [1, 2, 3].map((a) => ({ a, b: 0 }));
  assert.deepEqual(provePairs({ ...props, ...motion, ask, pairs }).rest, []);
  assert.deepEqual(asks.map(({ asked }) => asked.pairs.map(({ a }) => a)), [[1, 2, 3], [1], [2]]);
  for (const [i, at] of [[1, 0.25], [2, 0.75]] as const) {
    const { from, to } = asks[i]!.asked.domain[0]!;
    assert.ok(from < at && to > at && to - from < 0.05);
  }
});

test("touching padded leaves share one renewal without crossing a clear hole", () => {
  const domains: Asked["domain"][] = [];
  const span = (from: number, to: number) => ({
    from: Float64Array.of(from), to: Float64Array.of(to), least: 0,
    missed: { from: null, to: null }, worst: null, cause: "unresolved" as const,
  });
  const result = provePairs({
    ...props, place: () => {}, vary: () => {}, bend: () => {},
    ask: ({ domain }) => {
      domains.push(domain);
      if (domains.length === 1) return { success: true, value: [{
        pair: 0, type: "undecided", least: 0, reason: "unresolved",
        spans: [span(0, 0.25), span(0.25, 0.5), span(0.75, 1)],
      }] };
      return { success: true, value: [{ pair: 0, type: "clear", least: 1, spans: [], reason: null }] };
    },
  });
  assert.deepEqual(result.rest, []);
  assert.deepEqual(domains, [[{ from: 0, to: 1 }], [{ from: 0, to: 0.5 }], [{ from: 0.75, to: 1 }]]);
});

test("a proven physical gap inside the final padding needs only the coarse proof", () => {
  // The centres are 9/8 m apart and the radii sum to 1 m.
  const distance = 1 / 8;
  for (const margin of [1e-6, 1e-5 + 1e-9]) {
    const { ask, asks, motion } = moving({ count: 1, speed: 0, bend: 0, at: () => [0, distance] });
    const gap = distance - margin;
    const { least, rest } = provePairs({ ...props, gap, ...motion, ask });
    assert.deepEqual(rest, []);
    assert.ok(least >= gap && least <= distance, String(least));
    assert.deepEqual(asks.map(({ asked }) => asked.slack), [1e-3]);
  }
});

test("a padded witness cannot close a missing lower bound or an exhausted proof", () => {
  const distance = GAP + 1e-6;
  const witness = {
    distance, gapUpperBound: distance, pointA: { x: 0, y: 0, z: 0 },
    pointB: { x: 0, y: distance, z: 0 }, normal: { x: 0, y: 1, z: 0 },
  };
  for (const cause of ["budget", "unsupported", "unresolved"] as const) {
    const asks: number[] = [];
    const least = cause === "unresolved" ? GAP - 1e-6 : GAP;
    const { rest } = provePairs({
      ...props, place: () => {}, vary: () => {}, bend: () => {},
      ask: ({ slack }) => {
        asks.push(slack);
        return { success: true, value: [{
          pair: 0, type: "below", least, reason: null,
          spans: [{
            from: Float64Array.of(0), to: Float64Array.of(1), least, cause,
            missed: { from: null, to: null }, worst: { ...witness, at: Float64Array.of(0.5) },
          }],
        }] };
      },
    });
    assert.deepEqual(asks, cause === "unresolved" ? props.slacks : [props.slacks[0]]);
    assert.deepEqual(rest.map(({ answer }) => answer.spans[0]!.cause), [cause]);
    assert.equal(rest[0]!.answer.least, least);
  }
});

test("a padded minimum above the physical gap renews only until final slack or a stopped proof", () => {
  for (const cause of ["unresolved", "unsupported", "budget"] as const) {
    const asks: number[] = [];
    const least = GAP + 1e-6;
    const result = provePairs({
      ...props, place: () => {}, vary: () => {}, bend: () => {},
      ask: ({ slack, blockedGap }) => {
        assert.equal(blockedGap, GAP);
        asks.push(slack);
        return { success: true, value: [{
          pair: 0, type: "undecided", least, reason: cause,
          spans: [{
            from: Float64Array.of(0), to: Float64Array.of(1), least,
            missed: { from: null, to: null }, worst: null, cause,
          }],
        }] };
      },
    });
    if (cause === "unresolved") {
      assert.deepEqual(asks, props.slacks);
      assert.equal(result.least, least);
      assert.deepEqual(result.rest, []);
    } else {
      assert.deepEqual(asks, [props.slacks[0]]);
      assert.equal(result.least, Infinity);
      assert.deepEqual(result.rest.map(({ answer }) => answer.spans[0]!.cause), [cause]);
    }
  }
});

test("an answer that names no span is asked again over its whole time, and an untested pair is not", (): void => {
  for (const [type, asked] of [["undecided", 2], ["untested", 1]] as const) {
    const domains: Asked["domain"][] = [];
    const { rest, least } = provePairs({
      ...props,
      place: () => {},
      vary: () => {},
      bend: () => {},
      ask: ({ domain }) => {
        domains.push(domain);
        return { success: true, value: [{ pair: 0, type, least: -Infinity, spans: [], reason: "" }] };
      },
    });
    assert.deepEqual(domains, Array.from({ length: asked }, () => [{ from: 0, to: 1 }]));
    assert.equal(least, Infinity);
    assert.deepEqual(rest.map(({ pair, interval, isSpent }) => [pair, interval, isSpent]), [[PAIR, props.interval, false]]);
  }
});
