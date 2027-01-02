import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceProof, AutoMoviePhysicsClearanceReading } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { provePlaced } from "./provePlaced";

const still = { x: 0, y: 0, z: 0, w: 1 };
const RADIUS: number = 0.05;
const ball = (id: string, radius: number = RADIUS): IAutoMovieRigSolid =>
  ({ kind: "sphere", id, material: "rubber", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } });
const bar = (id: string, halfExtents: { readonly x: number; readonly y: number; readonly z: number }): IAutoMovieRigSolid =>
  ({ kind: "box", id, material: "steel", halfExtents, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } });
const pairOf = (law: Partial<IPairLaw> = {}, a: number = 0, b: number = 1): IAskedPair =>
  ({ a, b, law: { type: "clear", isFirstInside: false, gap: 0.02, slack: 0.0025, statement: -1, away: true, yields: null, ...law } });

/**
 * Solids that stand free in the world, all but the first moving up and down.
 *
 * @param heightOf Metres of each one above the first at a second.
 * @param speed Its greatest speed, metres per second.
 */
function place(
  solids: readonly IAutoMovieRigSolid[],
  heightOf: (second: number, unit: number, side: "left" | "right") => number,
  speed: number,
  more: Partial<IPlacedUnits> = {},
) {
  const seconds: number[] = [];
  const bodies: IPlacedUnits["bodies"] = AutoMoviePhysicsClearancePreparing.prepare({
    links: solids.map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  }).value;
  const placed: IPlacedUnits = {
    bodies,
    prove: AutoMoviePhysicsClearanceProof.prepare()(bodies),
    slots: solids.map((_, unit) => unit),
    missing: solids.map(() => null),
    breaks: new Float64Array(0),
    place: (second, side, out) => {
      seconds.push(second);
      out.fill(0);
      for (let unit: number = 0; unit < solids.length; ++unit) {
        out[7 * unit + 1] = unit === 0 ? 0 : heightOf(second, unit, side);
        out[7 * unit + 6] = 1;
      }
    },
    vary: (from, to, out) => {
      out.fill(0);
      for (let unit: number = 1; unit < solids.length; ++unit) out[3 * unit] = speed * (to[0]! - from[0]!);
    },
    // Nothing is known of the accelerations, so the way alone has to prove it.
    bend: (_from, _to, out) => { out.fill(Infinity); },
    ...more,
  };
  return { placed, seconds };
}

describe("provePlaced", (): void => {
  test.each([8, 16])("prepares the two solids once for %i successive deepest knots", (count) => {
    const turns = Array.from({ length: count }, (_, i) => i + 0.41);
    const { placed, seconds } = place(
      [ball("a"), ball("b")],
      (t, _, side) => {
        const start = side === "left" && Number.isInteger(t) ? t - 1 : Math.floor(t);
        return 2 * RADIUS + 0.005 + 0.04 * Math.abs(t - start - 0.41);
      },
      0.04,
      {
        knots: Float64Array.of(0, ...turns, count),
        breaks: Float64Array.from({ length: count - 1 }, (_, i) => i + 1),
      },
    );
    let reads = 0;
    const bodies = {
      ...placed.bodies,
      // Reading the number of solids validates a pair at each pose.
      // Gathering their geometric cores should happen only once.
      cores: placed.bodies.cores.map((cores) => new Proxy(cores, {
        get(target, key) {
          if (key === "0") ++reads;
          return Reflect.get(target, key);
        },
      })),
    };
    const [result] = provePlaced({ ...placed, bodies }, [pairOf()], { start: 0, end: count }, 0.001);
    assert.deepEqual(result!.open, []);
    assert.deepEqual(result!.breaches.map(({ worst }) => worst), turns);
    assert.ok(result!.breaches.every(({ least }) => Math.abs(least - 0.005) < 1e-12));
    for (const turn of turns) assert.equal(seconds.filter((second) => second === turn).length, 1);
    assert.ok(reads <= 2, `${reads} solid cores for ${count} turns`);
    const positions = new Float64Array(14);
    for (const breach of result!.breaches) {
      placed.place(breach.worst, "right", positions);
      const direct = AutoMoviePhysicsClearanceReading.read({
        bodies, places: positions, pairs: [{ a: 0, b: 1, type: "apart", gap: 0.02 }],
      });
      assert.equal(direct.value[0]!.distance, breach.least);
    }
  });

  test("the deepest knot is placed once across slack groups and never for a clear pair", () => {
    const turn = 0.41;
    for (const clear of [false, true]) {
      const { placed, seconds } = place(
        [ball("a"), ball("b"), ball("c")],
        (t) => 2 * RADIUS + (clear ? 0.5 : 0.005) + 0.04 * Math.abs(t - turn),
        0.04,
        { knots: Float64Array.of(0, turn, 1) },
      );
      const found = provePlaced(placed, [pairOf(), pairOf({ slack: 0.001 }, 0, 2)], { start: 0, end: 1 }, 0.001);
      assert.equal(seconds.filter((t) => t === turn).length, clear ? 0 : 1);
      for (const one of found) {
        assert.deepEqual(one.open, []);
        assert.equal(one.breaches.length, clear ? 0 : 1);
        if (clear) continue;
        const breach = one.breaches[0]!;
        assert.equal(breach.worst, turn);
        assert.ok(Math.abs(breach.least - 0.005) < 1e-12);
      }
    }
  });

  test.each([
    ["between two pictures", 0.004],
    ["around one picture", AutoMovieGeometryMotionSampling.FRAME_STEP],
    ["around the third picture", 3 * AutoMovieGeometryMotionSampling.FRAME_STEP],
  ] as const)("a breach of 1.5 ms %s is told with its borders and its deepest second", (_, hit): void => {
    // The surfaces come within 2 mm of each other and leave again at 20 m/s.
    const { placed } = place([ball("a"), ball("b")], (second) => 2 * RADIUS + 0.002 + 20 * Math.abs(second - hit), 20);
    const [found] = provePlaced(placed, [pairOf()], { start: 0, end: 0.15 }, 0.0001);
    assert.deepEqual(found!.open, []);
    assert.equal(found!.breaches.length, 1);
    const { endsBelow, interval, least, startsBelow, worst } = found!.breaches[0]!;
    assert.deepEqual([startsBelow, endsBelow], [false, false]);
    // The proof stops where nothing can be deeper by more than the slack.
    assert.ok(least >= 0.002 - 1e-12 && least <= 0.002 + 0.0025, `${least}`);
    assert.ok(Math.abs(worst - hit) <= 0.0025 / 20);
    // The limit of 17.5 mm is passed 15.5 mm / 20 m/s before and behind.
    for (const [border, true_] of [[interval.start, hit - 0.0155 / 20], [interval.end, hit + 0.0155 / 20]] as const)
      assert.ok(Math.abs(border - true_) <= 0.0001 + 1e-12, `${border} of ${true_}`);
  });

  test("a pair that is clear keeps a proven least distance below the true one", (): void => {
    const { placed } = place([ball("a"), ball("b")], (second) => 0.2 + second, 1);
    const [found] = provePlaced(placed, [pairOf()], { start: 0, end: 1 }, 0.001);
    assert.deepEqual([found!.breaches, found!.open], [[], []]);
    assert.ok(found!.least >= 0.02 - 0.0025 && found!.least <= 0.1 + 1e-12);
  });

  test("two long bars whose balls overlap all the time are as cheap as two balls at that distance", (): void => {
    // They cross at 0.3 m, and each reaches a metre to both sides.
    const height = (second: number): number => 0.4 + 0.1 * second;
    const bars = place([bar("a", { x: 1, y: 0.05, z: 0.05 }), bar("b", { x: 0.05, y: 0.05, z: 1 })], height, 0.1);
    const balls = place([ball("a"), ball("b")], height, 0.1);
    for (const { placed } of [bars, balls]) {
      const [found] = provePlaced(placed, [pairOf()], { start: 0, end: 2 }, 0.001);
      assert.deepEqual([found!.breaches, found!.open], [[], []]);
    }
    assert.deepEqual(bars.seconds, balls.seconds);
    assert.deepEqual(balls.seconds, [0, 2]);
  });

  test("both sides of a jump are read, and no way is taken over it", (): void => {
    const cut: number = 0.5;
    for (const near of ["left", "right"] as const) {
      const heightOf = (second: number, _unit: number, side: "left" | "right"): number =>
        (second < cut || (second === cut && side === "left")) === (near === "left") ? 0.105 : 0.4;
      const { placed } = place([ball("a"), ball("b")], heightOf, 0, { breaks: Float64Array.of(cut) });
      const [found] = provePlaced(placed, [pairOf()], { start: 0, end: 1 }, 0.001);
      assert.deepEqual(found!.open, []);
      assert.deepEqual(found!.breaches.map(({ endsBelow, interval, startsBelow }) => [interval, startsBelow, endsBelow]), [
        [near === "left" ? { start: 0, end: cut } : { start: cut, end: 1 }, true, true],
      ]);
      // What lies outside the asked time is no border of it.
      const [half] = provePlaced(placed, [pairOf()], { start: near === "left" ? cut : 0, end: near === "left" ? 1 : cut }, 0.001);
      assert.equal(half!.breaches.length, 0);
    }
  });

  test("a flat deepest place that lasts to the end is told at the last pose, any other one where it begins to be deepest", (): void => {
    const falls = (second: number): number => 0.105 + Math.max(0, 0.5 - second);
    const down = place([ball("a"), ball("b")], falls, 1);
    const up = place([ball("a"), ball("b")], (second) => falls(1 - second), 1);
    const interval = { start: 0, end: 1 };
    const [last] = provePlaced(down.placed, [pairOf()], interval, 0.001);
    const [first] = provePlaced(up.placed, [pairOf()], interval, 0.001);
    assert.deepEqual([last!.breaches.length, last!.breaches[0]!.worst], [1, 1]);
    assert.deepEqual([first!.breaches.length, first!.breaches[0]!.worst], [1, 0]);
  });

  test("the one that has to stay inside is the one the law names, on either side of the pair", (): void => {
    const heightOf = (second: number): number => 0.2 * second;
    const law = { type: "inside", gap: 0, slack: 0.001 } as const;
    // A ball of 0.05 m leaves a room of 0.2 m in half height behind 0.15 m, at 0.75 s.
    const room = bar("room", { x: 0.2, y: 0.2, z: 0.2 });
    const inside = place([ball("a"), room], heightOf, 0.2);
    const outer = place([room, ball("a")], heightOf, 0.2);
    const [one] = provePlaced(inside.placed, [pairOf({ ...law, isFirstInside: true })], { start: 0, end: 1 }, 0.001);
    const [other] = provePlaced(outer.placed, [pairOf({ ...law, isFirstInside: false })], { start: 0, end: 1 }, 0.001);
    for (const found of [one!, other!]) {
      assert.equal(found.breaches.length, 1);
      const { interval, least, worst } = found.breaches[0]!;
      assert.ok(Math.abs(interval.start - (0.75 + 0.001 / 0.2)) <= 0.001 + 1e-9, `${interval.start}`);
      assert.ok(Math.abs(least + 0.05) <= 1e-9);
      assert.equal(worst, 1);
    }
  });

  test("mixed physical gaps keep separate interiors and a clear hole on the same motion", () => {
    // Surface distance rises from 0 to 1/16 at halfway and returns to zero.
    const { placed } = place([ball("a", 1 / 16), ball("b", 1 / 16)],
      (t) => 1 / 8 + Math.min(t, 1 - t) / 8, 1 / 8, { breaks: Float64Array.of(0.5) });
    // The last two orders put the crossings strictly inside dyadic leaves.
    for (const gaps of [[1 / 32, 1 / 16], [1 / 16, 1 / 32], [0.04, 0.06], [0.06, 0.04]]) {
      const pairs = gaps.map((gap) => pairOf({ gap, slack: 1 / 64 }));
      const results = provePlaced(placed, pairs, { start: 0, end: 1 }, 0.001);
      assert.deepEqual(results.map(({ pair }) => pair), pairs);
      for (const [i, gap] of gaps.entries()) {
        const { breaches, open } = results[i]!;
        const edge = 8 * (gap - 1 / 64);
        assert.equal(breaches.length, 2);
        assert.equal(breaches[0]!.interval.start, 0);
        assert.equal(breaches[1]!.interval.end, 1);
        assert.ok(Math.abs(breaches[0]!.interval.end - edge) <= 0.001);
        assert.ok(Math.abs(breaches[1]!.interval.start - (1 - edge)) <= 0.001);
        assert.ok(open.every(({ interval }) => interval.end < 0.5 || interval.start > 0.5));
      }
    }
  });

  test("pairs of different slack stand in their order, each judged by its own", (): void => {
    const { placed } = place([ball("a"), ball("b"), ball("c")], (_, unit) => (unit === 1 ? 0.118 : -0.118), 0);
    // The surfaces are 18 mm apart. A slack of 2.5 mm lets that pass for 20 mm, one of 1 mm does not.
    const pairs = [pairOf({ slack: 0.0025 }), pairOf({ slack: 0.001 }, 0, 2), pairOf({ slack: 0.0025 }, 0, 2), pairOf({ slack: 0.001 })];
    const found = provePlaced(placed, pairs, { start: 0, end: 1 }, 0.001);
    assert.deepEqual(found.map(({ pair }) => pair), pairs);
    assert.deepEqual(found.map(({ breaches }) => breaches.length), [0, 1, 0, 1]);
  });

  test("a pair that never leaves its limit ends undecided and is not called clear", (): void => {
    // It moves aside at a constant distance of just its limit, so no step proves or refutes it.
    const limit: number = 1 / 64;
    const { placed, seconds } = place([ball("a", 1 / 16), ball("b", 1 / 16)], () => 1 / 8 + limit, 1);
    const [found] = provePlaced(placed, [pairOf({ gap: 1 / 32, slack: 1 / 64 })], { start: 0, end: 0.5 }, 0.001);
    assert.equal(found!.breaches.length, 0);
    assert.ok(found!.open.length > 0);
    assert.ok(seconds.length <= 4 * 500 + 1024);
  });

  test("incoming limits stay measured while an isolated endpoint belongs only to its singleton query", () => {
    const interval = { start: 0, end: 1 };
    const { placed } = place([ball("a"), ball("b")], (t) => 0.125 - 0.02 * t, 0.02);
    const [incoming] = provePlaced(placed, [pairOf()], interval, 0.001);
    assert.equal(incoming!.breaches.length, 1);
    const hit = incoming!.breaches[0]!;
    assert.equal(hit.worst, 1);
    assert.ok(Math.abs(hit.interval.start - 0.375) <= 0.001 + 1e-12);
    assert.ok(Math.abs(hit.least - 0.005) <= 1e-12);
    const [instant] = provePlaced(placed, [pairOf()], { start: 1, end: 1 }, 0.001);
    assert.deepEqual(instant!.breaches.map(({ interval, worst }) => [interval, worst]), [[{ start: 1, end: 1 }, 1]]);
    assert.deepEqual(instant!.open, []);
  });

  test("a budget witness keeps its unknown remainder and excludes the terminal point", () => {
    const { placed } = place([ball("a"), ball("b")], () => 0.1, 0);
    const point = (second: number): AutoMoviePhysicsClearanceProof.IWorst => ({
      at: Float64Array.of(second), distance: 0, gapUpperBound: 0,
      pointA: { x: 0, y: 0.05, z: 0 }, pointB: { x: 0, y: 0.05, z: 0 }, normal: { x: 0, y: 1, z: 0 },
    });
    const [result] = provePlaced({
      ...placed,
      prove: (props) => {
        assert.equal(props.preserveLeaves, true);
        return { success: true, value: [{
          pair: 0, type: "below", least: -Infinity, reason: null,
          spans: [{
            from: Float64Array.of(0), to: Float64Array.of(1), least: -Infinity, cause: "budget",
            missed: { from: point(0), to: point(1) }, worst: point(0.5),
          }],
        }] };
      },
    }, [pairOf()], { start: 0, end: 1 }, 0.001);
    assert.deepEqual(result!.breaches.map(({ interval }) => interval), [
      { start: 0, end: 0 }, { start: 0.5, end: 0.5 },
    ]);
    assert.deepEqual(result!.open.map(({ interval }) => interval), [{ start: 0, end: 1 }]);
    assert.match(result!.open[0]!.missing, /poses/);
    assert.equal(result!.least, -Infinity);
  });

  test("without a bound of the way a pair is untested, at one second it is read", (): void => {
    const { placed } = place([ball("a"), ball("b")], () => 0.4, 0, { vary: (_from, _to, out) => { out.fill(Infinity); } });
    const interval = { start: 0, end: 0.02 };
    const [over] = provePlaced(placed, [pairOf()], interval, 0.001);
    assert.equal(over!.breaches.length, 0);
    assert.deepEqual(over!.open.map((one) => one.interval), [interval]);
    assert.match(over!.open[0]!.missing, /bound/);
    const { placed: known, seconds } = place([ball("a"), ball("b")], () => 0.4, 0);
    const [at] = provePlaced(known, [pairOf()], { start: 0.01, end: 0.01 }, 0.001);
    assert.deepEqual([at!.breaches, at!.open, seconds], [[], [], [0.01]]);
  });

  test("preserves remapped pair-indexed errors and undecided warnings alongside valid overlap witnesses", (): void => {
    const { placed } = place(
      [ball("a"), ball("b"), ball("c"), ball("d")],
      (_, unit) => (unit === 1 ? 0.05 : 0.4),
      0,
    );
    // Pair 0 (slack 0.0025): valid overlap (centers 0.05 apart, radii 0.05+0.05 -> distance -0.05).
    // Pairs 1 and 2 (slack 0.001): injected unreadable pair errors, plus an undecided warning on pair 0.
    const pairs = [
      pairOf({ slack: 0.0025 }, 0, 1),
      pairOf({ slack: 0.001 }, 0, 2),
      pairOf({ slack: 0.001 }, 0, 3),
    ];
    const baseProve = placed.prove;
    const injected: IPlacedUnits = {
      ...placed,
      prove: (props) => {
        const real = baseProve(props);
        if (props.slack === 0.0025) {
          return {
            success: true,
            value: real.value,
            warnings: [stagedFinding("AutoMoviePhysicsClearanceProof.prove", {
              kind: "undecided",
              severity: "warning",
              segments: ["pairs", 0],
              value: 0,
              expected: "Exact proof",
              reason: "Pair 0 refinement stopped with inexact bound.",
              fix: "Tighten budget.",
            })],
          };
        }
        return {
          success: false,
          value: props.pairs.map((_, pair) => ({
            pair,
            type: "untested" as const,
            least: -Infinity,
            reason: `Pair ${pair} unreadable.`,
            spans: [],
          })),
          errors: [0, 1].map((local) =>
            stagedFinding("AutoMoviePhysicsClearanceProof.prove", {
              kind: "range",
              segments: ["pairs", local],
              value: local,
              expected: "Valid pair",
              reason: `Pair ${local} has invalid pose.`,
              fix: "Provide finite pose.",
            }),
          ),
        };
      },
    };
    const collected: StagedFinding[] = [];
    const results = provePlaced(injected, pairs, { start: 0, end: 1 }, 0.001, collected);
    // Pair 0 retains its exact overlapping witness (-0.05 m) AND its undecided warning.
    assert.equal(results[0]!.breaches.length, 1);
    assert.ok(Math.abs(results[0]!.breaches[0]!.least + 0.05) < 1e-12);
    assert.deepEqual(results[0]!.findings?.map((f) => [f.kind, f.severity, f.segments]), [
      ["undecided", "warning", ["pairs", 0]],
    ]);
    // Pairs 1 and 2 retain their open spans AND remapped caller indices ["pairs", 1] and ["pairs", 2].
    assert.equal(results[1]!.open.length, 1);
    assert.equal(results[2]!.open.length, 1);
    assert.deepEqual(results[1]!.findings?.map((f) => [f.segments, f.reason]), [
      [["pairs", 1], "Pair 1 has invalid pose."],
    ]);
    assert.deepEqual(results[2]!.findings?.map((f) => [f.segments, f.reason]), [
      [["pairs", 2], "Pair 2 has invalid pose."],
    ]);
    assert.equal(collected.length, 3);
  });
});
