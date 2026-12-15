import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
  IAutoMovieViewPartTop,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import { humanConicLoftPart } from "./humanConicLoftPart";
import { humanConicLoftResolver } from "./humanConicLoftResolver";
import type { IHumanConicLoftResolver } from "./IHumanConicLoftResolver";

/**
 * Synthetic circular-section tube with a nonlinear radius law, one relief, a
 * curvature match and a closing top cap: every resolver consumer (refinement,
 * cap preparation, curvature matching) runs. No specimen constants.
 */
function makeFamily(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 25, 50, 75, 100, 150, 200, 300, 400];
  const radii: number[] = knots.map(
    (s: number): number => 30 + 20 * (s / 400) ** 2,
  );
  const rho: number = Math.SQRT2 - 1;
  return {
    name: "synthetic.tube",
    centres: [
      [0, 500, 30],
      [0, 100, 30],
    ],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values: [
      radii.map((r: number): number => r),
      radii.map((): number => 0),
      radii.map((): number => 0),
      radii.map((r: number): number => r),
      radii.map((r: number): number => -r),
      radii.map((): number => 0),
      radii.map((): number => 0),
      radii.map((r: number): number => -r),
      radii.map((): number => rho),
      radii.map((): number => rho),
      radii.map((): number => rho),
      radii.map((): number => rho),
    ],
    curvatureMatch: { anchor: 1, stations: [80, 120, 280, 320] },
    reliefs: [
      {
        name: "bump",
        stations: { start: 100, end: 200 },
        phases: { start: 0, end: 1 },
        axis: [1, 0, 0],
        rows: 7,
        columns: 7,
        heights: Array.from({ length: 49 }, (): number => 0),
      },
    ],
    tips: [null, { from: 390, tip: 420, own: true }],
    turn: 0.15,
  };
}

/** Strictly compare two scalars bit for bit, distinguishing zero signs. */
function bits(a: number, b: number, site: string): void {
  assert.ok(
    Object.is(a, b),
    site + ": " + a + " vs " + b + " are not bit-identical",
  );
}

function numbers(a: readonly number[], b: readonly number[], site: string): void {
  assert.strictEqual(a.length, b.length, site + ".length");
  a.forEach((x: number, i: number): void => bits(x, b[i]!, site + "[" + i + "]"));
}

function outline(
  a: IAutoMovieViewPart.IOutline,
  b: IAutoMovieViewPart.IOutline,
  site: string,
): void {
  assert.strictEqual(a.knots.length, b.knots.length, site + ".knots.length");
  a.knots.forEach((knot: IAutoMovieViewPart.IKnot, i: number): void => {
    const other: IAutoMovieViewPart.IKnot = b.knots[i]!;
    const at: string = site + ".knots[" + i + "]";
    assert.strictEqual(knot.site, other.site, at + ".site");
    bits(knot.station, other.station, at + ".station");
    bits(knot.value, other.value, at + ".value");
    assert.strictEqual(knot.jet, other.jet, at + ".jet");
  });
}

function quarters(
  a: readonly IAutoMovieViewPart.IOutline[],
  b: readonly IAutoMovieViewPart.IOutline[],
  site: string,
): void {
  a.forEach((o: IAutoMovieViewPart.IOutline, q: number): void =>
    outline(o, b[q]!, site + "[" + q + "]"),
  );
}

/** Bit-identity over every emitted scalar: outlines, stations, samples, phases. */
function bitEqualParts(a: IAutoMovieViewPart, b: IAutoMovieViewPart): void {
  assert.strictEqual(a.name, b.name);
  assert.strictEqual(a.pole, b.pole);
  bits(a.samples, b.samples, "samples");
  bits(a.order, b.order, "order");
  numbers(a.stations, b.stations, "stations");
  assert.strictEqual(a.phases === undefined, b.phases === undefined, "phases");
  if (a.phases !== undefined) numbers(a.phases, b.phases!, "phases");
  outline(a.front.positive, b.front.positive, "front.positive");
  outline(a.front.negative, b.front.negative, "front.negative");
  outline(a.side.positive, b.side.positive, "side.positive");
  outline(a.side.negative, b.side.negative, "side.negative");
  assert.strictEqual(a.fullness.kind, b.fullness.kind);
  if (a.fullness.kind !== "top" || b.fullness.kind !== "top") return;
  const af: IAutoMovieViewPartTop = a.fullness;
  const bf: IAutoMovieViewPartTop = b.fullness;
  quarters(af.shoulders, bf.shoulders, "fullness.shoulders");
  assert.strictEqual(af.touch === undefined, bf.touch === undefined);
  if (af.touch !== undefined) quarters(af.touch, bf.touch!, "fullness.touch");
  assert.strictEqual(af.pieces === undefined, bf.pieces === undefined);
  if (af.pieces !== undefined)
    af.pieces.forEach((splits, q: number): void => {
      const other = bf.pieces![q]!;
      assert.strictEqual(splits.length, other.length, "pieces[" + q + "]");
      splits.forEach((piece, p: number): void => {
        const site: string = "pieces[" + q + "][" + p + "]";
        outline(piece.u, other[p]!.u, site + ".u");
        outline(piece.v, other[p]!.v, site + ".v");
        outline(piece.angle, other[p]!.angle, site + ".angle");
        outline(piece.shoulder, other[p]!.shoulder, site + ".shoulder");
      });
    });
}

describe("humanConicLoftResolver", () => {
  test("returns the identical chain instance on a repeated read of one station", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeFamily();
    const resolver: IHumanConicLoftResolver = humanConicLoftResolver(family);
    const first = resolver.resolve(100);
    assert.strictEqual(resolver.resolve(100), first);
    assert.strictEqual(resolver.resolve(100), first);
    resolver.resolve(150);
    assert.strictEqual(resolver.reads, 4);
    assert.strictEqual(resolver.hits, 2);
  });

  test("applies the curvature match once per station, memoized", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeFamily();
    const resolver: IHumanConicLoftResolver = humanConicLoftResolver(family);
    const memoized = resolver.resolve(200);
    const fresh: IHumanConicLoftResolver = humanConicLoftResolver(family);
    const reference = fresh.resolve(200);
    memoized.input.shoulders.forEach((shoulder: number, k: number): void =>
      bits(shoulder, reference.input.shoulders[k]!, "shoulders[" + k + "]"),
    );
    memoized.input.points.forEach((p, k: number): void => {
      bits(p[0], reference.input.points[k]![0], "points[" + k + "][0]");
      bits(p[1], reference.input.points[k]![1], "points[" + k + "][1]");
    });
    assert.strictEqual(resolver.resolve(200), memoized);
  });

  test("parts built on a shared resolver, reliefs-stripped probes included, are bit-identical to unmemoized builds", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeFamily();
    const requested: number[] = [...family.knots];
    const reference: IAutoMovieViewPart = humanConicLoftPart(
      family,
      requested,
    );

    // The leaf pattern: reliefs-stripped probe builds first, then the full build, all on one resolver.
    const shared: IHumanConicLoftResolver = humanConicLoftResolver(family);
    const stripped: IAutoMovieHumanConicLoft.IFamily = {
      ...family,
      reliefs: undefined,
    };
    humanConicLoftPart(stripped, [0, 100, 200, 300, 400], shared);
    humanConicLoftPart(
      stripped,
      [0, 50, 100, 150, 200, 250, 300, 350, 400],
      shared,
    );
    const memoized: IAutoMovieViewPart = humanConicLoftPart(
      family,
      requested,
      shared,
    );
    assert.ok(shared.hits > 0, "the probes never served a cached station");
    bitEqualParts(memoized, reference);

    // A second full build on the same resolver stays bit-identical.
    bitEqualParts(humanConicLoftPart(family, requested, shared), reference);
  });

  test("is deterministic: two independent builds of one family agree bit for bit", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeFamily();
    bitEqualParts(
      humanConicLoftPart(family, [...family.knots]),
      humanConicLoftPart(family, [...family.knots]),
    );
  });

  test("bounds repeated-station reads to O(1) underlying evaluations and scales linearly over distinct stations", (): void => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeFamily();
    let row0Reads: number = 0;
    const proxiedRow0: number[] = new Proxy(family.values[0]!, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++row0Reads;
        return Reflect.get(target, prop);
      },
    });
    const trackedFamily: IAutoMovieHumanConicLoft.IFamily = {
      ...family,
      values: [proxiedRow0, ...family.values.slice(1)],
    };
    const resolver: IHumanConicLoftResolver =
      humanConicLoftResolver(trackedFamily);
    const readsAfterSetup: number = row0Reads;

    // 100 repeated reads of one interior station (125 sits strictly inside span
    // [100, 150]) must incur 99 cache hits and read the spline value row
    // exactly twice (`ys[k]` and `ys[k + 1]` on the single initial miss).
    for (let i: number = 0; i < 100; ++i) resolver.resolve(125);
    assert.strictEqual(resolver.reads, 100);
    assert.strictEqual(resolver.hits, 99);
    const readsAfterFirstStation: number = row0Reads - readsAfterSetup;
    assert.strictEqual(
      readsAfterFirstStation,
      2,
      `expected exact 2 row0 reads (ys[k], ys[k+1]) for 100 repeated calls at station 125, got ${readsAfterFirstStation}`,
    );

    // 20 distinct stations scale linearly with zero spurious misses across
    // forward, reversed, and interleaved revisits.
    const distinct: number[] = Array.from(
      { length: 20 },
      (_: unknown, i: number): number => 10 + i * 15,
    );
    for (const s of distinct) resolver.resolve(s);
    assert.strictEqual(resolver.reads, 120);
    assert.strictEqual(resolver.hits, 99);
    const readsBeforeRevisit: number = row0Reads;
    for (let i: number = distinct.length - 1; i >= 0; --i)
      resolver.resolve(distinct[i]!);
    for (let i: number = 0; i < distinct.length; i += 2)
      resolver.resolve(distinct[i]!);
    for (let i: number = 1; i < distinct.length; i += 2)
      resolver.resolve(distinct[i]!);
    assert.strictEqual(resolver.reads, 160);
    assert.strictEqual(resolver.hits, 139);
    assert.strictEqual(
      row0Reads,
      readsBeforeRevisit,
      "revisiting cached stations in reversed or interleaved order must perform zero underlying spline reads",
    );

    // Changed input isolation: a family with modified field values produces a
    // distinct resolved section with zero cross-resolver cache leakage.
    const modifiedFamily: IAutoMovieHumanConicLoft.IFamily = {
      ...family,
      values: [
        family.values[0]!.map((v: number): number => v + 5),
        ...family.values.slice(1),
      ],
    };
    const modifiedResolver: IHumanConicLoftResolver =
      humanConicLoftResolver(modifiedFamily);
    const basePoint0: number = resolver.resolve(125).input.points[0]![0];
    const modifiedPoint0: number =
      modifiedResolver.resolve(125).input.points[0]![0];
    assert.notStrictEqual(modifiedPoint0, basePoint0);
  });
});
