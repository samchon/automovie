import type {
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Assert two loft parts agree field by field: outlines, stations, phases,
 * reliefs and the axis frames at every station. Knot values are judged by
 * `value` — the default bit-identity, or a tight tolerance where
 * transcendental rounding walls stand. Structure — stations, knot sites,
 * counts and every copied scalar — always compares bit for bit.
 *
 * Bit-identity exempts the sign of an exact zero: IEEE addition collapses
 * (-0) + (+0) to +0 while a plain negation keeps -0, so which sign a zero
 * carries is an artifact of the arithmetic path, not geometric content.
 * Every nonzero bit pattern must match exactly.
 */
export function assertViewPartsEqual(
  a: IAutoMovieViewPart,
  b: IAutoMovieViewPart,
  value?: (x: number, y: number, at: string) => void,
): void {
  function bitEqual(x: number, y: number): boolean {
    return Object.is(x, y) || (x === 0 && y === 0);
  }
  const judge: (x: number, y: number, at: string) => void =
    value ??
    ((x: number, y: number, at: string): void =>
      assert.ok(
        bitEqual(x, y),
        at + ": " + x + " vs " + y + " are not bit-identical",
      ));
  function bits(x: number, y: number, at: string): void {
    assert.ok(
      bitEqual(x, y),
      at + ": " + x + " vs " + y + " are not bit-identical",
    );
  }
  function numbers(
    x: readonly number[],
    y: readonly number[],
    at: string,
  ): void {
    assert.strictEqual(x.length, y.length, at + ".length");
    x.forEach((v: number, i: number): void => bits(v, y[i]!, at + "[" + i + "]"));
  }
  function outline(
    x: IAutoMovieViewPart.IOutline,
    y: IAutoMovieViewPart.IOutline,
    at: string,
  ): void {
    assert.strictEqual(x.knots.length, y.knots.length, at + ".knots.length");
    x.knots.forEach((knot: IAutoMovieViewPart.IKnot, i: number): void => {
      const other: IAutoMovieViewPart.IKnot = y.knots[i]!;
      const site: string = at + ".knots[" + i + "]";
      assert.strictEqual(knot.site, other.site, site + ".site");
      bits(knot.station, other.station, site + ".station");
      judge(knot.value, other.value, site + ".value");
      assert.strictEqual(knot.jet, other.jet, site + ".jet");
    });
  }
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
  const bf = b.fullness;
  a.fullness.shoulders.forEach(
    (o: IAutoMovieViewPart.IOutline, q: number): void =>
      outline(o, bf.shoulders[q]!, "shoulders[" + q + "]"),
  );
  a.fullness.touch!.forEach((o: IAutoMovieViewPart.IOutline, q: number): void =>
    outline(o, bf.touch![q]!, "touch[" + q + "]"),
  );
  a.fullness.pieces!.forEach((splits, q: number): void => {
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
  assert.strictEqual(a.reliefs === undefined, b.reliefs === undefined);
  if (a.reliefs !== undefined) {
    assert.strictEqual(a.reliefs.length, b.reliefs!.length);
    a.reliefs.forEach((relief: IAutoMovieLoftRelief, r: number): void => {
      const other: IAutoMovieLoftRelief = b.reliefs![r]!;
      const site: string = "reliefs[" + r + "]";
      assert.strictEqual(relief.name, other.name, site + ".name");
      bits(relief.phases.start, other.phases.start, site + ".phases.start");
      bits(relief.phases.end, other.phases.end, site + ".phases.end");
      bits(
        relief.stations.start,
        other.stations.start,
        site + ".stations.start",
      );
      bits(relief.stations.end, other.stations.end, site + ".stations.end");
      numbers(relief.axis, other.axis, site + ".axis");
      numbers(relief.heights, other.heights, site + ".heights");
      if (relief.shift !== undefined)
        numbers(relief.shift, other.shift!, site + ".shift");
      if (relief.turn !== undefined)
        numbers(relief.turn, other.turn!, site + ".turn");
    });
  }
  for (const station of a.stations) {
    const fa: IAutoMovieLoftSectionFrame = a.axis.at(station);
    const fb: IAutoMovieLoftSectionFrame = b.axis.at(station);
    const site: string = "axis@" + station;
    numbers(fa.origin, fb.origin, site + ".origin");
    numbers(fa.u, fb.u, site + ".u");
    numbers(fa.v, fb.v, site + ".v");
  }
}
