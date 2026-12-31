import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { IAutoMovieGeometryLineCourse } from "../../model/IAutoMovieGeometryLineCourse";
import { preparePointSegmentLength } from "../segment-geometry/pointSegmentParameter";
import { addScaled, cross, distance, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { ILineStop } from "./ILineStop";
import { joinCourse } from "./joinCourse";
import { layCourse } from "./layCourse";
import { layLine } from "./layLine";

const at = (x: number, y: number, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
const point = (place: IAutoMovieVector3): ILineStop => ({ type: "point", at: place });
const round = (
  place: IAutoMovieVector3, radius: number, axis: IAutoMovieVector3 | null,
): ILineStop.IRound => ({ type: "round", at: place, radius, axis, side: at(0, 1) });
const lay = (
  stops: readonly ILineStop[], length: number | null, within: number, hangs?: readonly number[],
): IAutoMovieGeometryLineCourse => joinCourse(layCourse(stops, length, within, hangs));

/** A horizontal axis, turned about Y from Z by an angle in degrees. */
const level = (degrees: number): IAutoMovieVector3 =>
  at(Math.sin(degrees * Math.PI / 180), 0, Math.cos(degrees * Math.PI / 180));

test("a line leaves two unequal supports where one catenary touches both", (): void => {
  // y = a cosh(u) over x = a u. Each support lies under the curve and touches it at `u`. The line
  // meets the first one, and leaves the last one, on a tangent of 0.4 m at the angle `held`.
  for (const { a, u, radii, held } of [
    { a: 1, u: [-0.8, 1.1], radii: [0.5, 0.2], held: [0.7, -0.5] },
    { a: 2, u: [-0.5, 0.3], radii: [0.1, 0.8], held: [0.3, -0.4] },
    { a: 0.25, u: [-1.6, 0.6], radii: [1, 0.3], held: [0.7, -1] },
  ] as const) for (const ball of [true, false]) for (const heading of [0, 2.2]) {
    const across: IAutoMovieVector3 = at(Math.cos(heading), 0, Math.sin(heading));
    const along = (angle: number): IAutoMovieVector3 => ({ ...scale(across, Math.cos(angle)), y: Math.sin(angle) });
    const outward = (angle: number): IAutoMovieVector3 => ({ ...scale(across, -Math.sin(angle)), y: Math.cos(angle) });
    const ends = ([0, 1] as const).map((i) => {
      const place: IAutoMovieVector3 = { ...scale(across, a * u[i]), y: a * Math.cosh(u[i]) };
      const slope: number = Math.atan(Math.sinh(u[i]));
      const center: IAutoMovieVector3 = addScaled(place, outward(slope), -radii[i]);
      const grip: IAutoMovieVector3 = addScaled(
        addScaled(center, outward(held[i]), radii[i]), along(held[i]), i === 0 ? -0.4 : 0.4,
      );
      const body = round(center, radii[i], ball ? null : at(-across.z, 0, across.x));
      return { place, grip, body, arc: radii[i] * Math.abs(held[i] - slope) };
    });
    const [first, last] = [ends[0]!, ends[1]!];
    const length: number = 0.8 + first.arc + last.arc + a * (Math.sinh(u[1]) - Math.sinh(u[0]));
    for (const within of [1e-3, 1e-4, 1e-6]) for (const reverse of [false, true]) {
      const [from, to] = reverse ? [last, first] : [first, last];
      const { pieces } = lay([point(from.grip), from.body, to.body, point(to.grip)], length, within, [1]);
      const told: string = JSON.stringify({ a, ball, heading, within, reverse });
      assert.deepEqual(pieces.map(({ type }) => type), ["stretch", "contact", "stretch", "contact", "stretch"], told);
      const free = pieces[2] as IAutoMovieGeometryLineCourse.IStretch;
      assert.equal(free.unmet, null, told);
      // A chord is no longer than its arc, so the reach along the arc bounds the distance too.
      const reach: number = within / 16 + 1e-12;
      assert.ok(distance(free.from, from.place) <= reach, `${told} ${distance(free.from, from.place)}`);
      assert.ok(distance(free.to, to.place) <= reach, `${told} ${distance(free.to, to.place)}`);
      assert.ok(nclose(pieces[1]!.length, from.arc, reach), told);
      assert.ok(nclose(pieces[3]!.length, to.arc, reach), told);
      assert.ok(nclose(pieces.reduce((sum, piece) => sum + piece.length, 0), length, 1e-12), told);
    }
  }
});

describe("the arcs on a support stay within the tolerance of the shortest way over it", (): void => {
  const pair = [at(-2, 0, 0.3), at(2, -0.1, -0.2)] as const;
  const row = (axes: readonly (IAutoMovieVector3 | null)[], aligned = false): readonly ILineStop[] => [
    point(pair[0]),
    ...axes.map((axis, i) => {
      const x = -1.2 + 2.4 * i / (axes.length - 1);
      // In plan the chord runs from (-2, 0.3) to (2, -0.2).
      const z = aligned && !axis ? 0.3 - (x + 2) / 8 : 0;
      return round(at(x, 0.1 * (i % 2), z), 0.15 + 0.05 * i, axis);
    }),
    point(pair[1]),
  ];
  // The tight line clears these guides, and the slack brings it down on them.
  const over = (axis: IAutoMovieVector3 | null): readonly ILineStop[] =>
    [point(at(-1, 0.3, 0.1)), round(at(0, 0), 0.15, axis), point(at(1, 0.25, -0.2))];
  for (const [name, stops, share, hangs, firstClear] of [
    ["parallel", row([level(0), level(0)]), 1.03, [1]],
    ["angled", row([level(0), level(30)]), 1.03, [1]],
    ["balls", row([null, null], true), 1.03, [1]],
    ["ball and cylinder", row([null, level(20)], true), 1.03, undefined],
    ["first ball clear", row([null, null]), 1.03, [1], true],
    ["first ball clear beside cylinder", row([null, level(20)]), 1.03, undefined, true],
    ["chain of three", row([level(20), level(-15), level(30)]), 1.03, undefined],
    ["tilted guide below", over(normalize(at(0.3, 0.2, 1))), 1.1, undefined],
    ["ball below", over(null), 1.1, undefined],
  ] as const) for (const within of [1e-3, 1e-5]) test(`${name} within ${within}`, () => {
    const tight: number = lay(stops, null, within).tight;
    const length: number = tight * share;
    const course = lay(stops, length, within, hangs);
    const told: string = `${name}, ${within}`;
    assert.equal(course.tight, tight, told);
    assert.ok(nclose(course.pieces.reduce((sum, piece) => sum + piece.length, 0), length, 1e-12), told);
    const drawn: readonly IAutoMovieVector3[] = layLine(stops, length, within, hangs).points;
    let place: IAutoMovieVector3 = drawn[0]!;
    for (const piece of course.pieces) {
      assert.ok(vclose(piece.from, place, 1e-12), told);
      if (piece.type === "stretch") assert.equal(piece.unmet, null, told);
      // The drawing turns at each place where the course changes.
      assert.ok(drawn.some((each) => distance(each, piece.to) <= 1e-12), told);
      place = piece.to;
    }
    assert.ok(vclose(place, drawn.at(-1)!, 1e-12), told);
    for (const body of stops) {
      if (body.type !== "round") continue;
      const arcs = course.pieces.filter((piece): piece is IAutoMovieGeometryLineCourse.IContact =>
        piece.type === "contact" && Math.abs(gap(body, piece.from)) <= 1e-9 && Math.abs(gap(body, piece.to)) <= 1e-9);
      const radial = (p: IAutoMovieVector3) => {
        const delta = subtract(p, body.at);
        return body.axis ? addScaled(delta, body.axis, -dot(delta, body.axis)) : delta;
      };
      let least = Infinity;
      for (let i = 1; i < drawn.length; ++i) {
        const nearest = preparePointSegmentLength(radial(drawn[i - 1]!), radial(drawn[i]!));
        least = Math.min(least, nearest(at(0, 0)) - body.radius);
      }
      if (firstClear && body === stops[1]) {
        // The first centre at z = 0 is off the chord by 0.2 / sqrt(1 + 1/64),
        // more than its 0.15 m radius. Check every drawn edge of the slack line too.
        assert.ok(0.2 / Math.sqrt(1 + 1 / 64) > body.radius);
        assert.ok(least > within, `${told} gap ${least}`);
        assert.equal(arcs.length, 0, told);
        continue;
      }
      assert.ok(arcs.length > 0, `${told} at ${body.at.x} gap ${least}`);
      if (name === "parallel") assert.equal(arcs.length, 1, told);
      assert.ok(bow(body, arcs) <= within / 16 + 1e-12, `${told}: ${bow(body, arcs)}`);
    }
  });
});

test("a line barely longer than its tight way keeps its length and its places", (): void => {
  const stops: readonly ILineStop[] = [
    point(at(-2, 0, 0.3)), round(at(-1, 0), 0.15, level(0)), round(at(1, 0.1), 0.2, level(30)), point(at(2, -0.1, -0.2)),
  ];
  const { tight, pieces } = lay(stops, null, 1e-4);
  const course = lay(stops, tight * (1 + 1e-10), 1e-4);
  assert.ok(nclose(course.pieces.reduce((sum, piece) => sum + piece.length, 0), tight * (1 + 1e-10), 1e-12));
  // A slack s bows a stretch of length d by sqrt(3 s d / 8), and shifts a place on a support by less.
  const shift: number = Math.sqrt(3 * 1e-10 * tight * tight / 8);
  const free = (each: IAutoMovieGeometryLineCourse): readonly IAutoMovieGeometryLineCourse["pieces"][number][] =>
    each.pieces.filter(({ type }) => type === "stretch");
  const before = pieces.filter(({ type }) => type === "stretch");
  assert.equal(free(course).length, before.length);
  for (const [i, piece] of free(course).entries()) {
    assert.ok(distance(piece.from, before[i]!.from) <= shift);
    assert.ok(distance(piece.to, before[i]!.to) <= shift);
  }
});

test("a course draws no point, and its supports are prepared alike for every tolerance", (): void => {
  const read = (within: number) => {
    let places: number = 0;
    let radii: number = 0;
    const support = (x: number, radius: number): ILineStop.IRound => ({
      type: "round", axis: at(0, 0, 1), side: at(0, 1),
      get at(): IAutoMovieVector3 {
        ++places;
        return at(x, 0);
      },
      get radius(): number {
        ++radii;
        return radius;
      },
    });
    const stops: readonly ILineStop[] = [point(at(-2, 0)), support(-1, 0.5), support(1, 0.2), point(at(2, 0))];
    // Each free stretch that is drawn rounds the number of its chords up once.
    const rounded = vi.spyOn(Math, "ceil");
    try {
      const course = lay(stops, 5, within);
      const laid: number = rounded.mock.calls.length;
      const counts = { places, radii };
      const { points } = layLine(stops, 5, within);
      return { course, laid, drawn: rounded.mock.calls.length - laid, points: points.length, ...counts };
    } finally {
      rounded.mockRestore();
    }
  };
  const [coarse, fine] = [read(1e-3), read(1e-9)];
  for (const each of [coarse, fine]) {
    assert.equal(each.laid, 0);
    assert.ok(each.drawn >= 3);
    assert.equal(each.course.pieces.length, 5);
  }
  assert.ok(fine.points > 100 * fine.course.pieces.length);
  // The search reads the radius in each update, and the place of a support only to prepare it.
  assert.ok(fine.radii > coarse.radii);
  assert.equal(fine.places, coarse.places);
});

test("an edited length and its return lay the course of a fresh call", (): void => {
  const build = (): readonly ILineStop[] => [
    point(at(-2, 0, 0.3)), round(at(-1, 0), 0.15, level(0)), round(at(1, 0.1), 0.2, null), point(at(2, -0.1, -0.2)),
  ];
  const facts = ({ tight, pieces }: IAutoMovieGeometryLineCourse): unknown => ({
    tight,
    pieces: pieces.map((piece) => piece.type === "stretch" ? piece : {
      ...piece, at: [0, 0.3, 1].map((share) => piece.at(share)), tangent: [0, 0.3, 1].map((share) => piece.tangent(share)),
    }),
  });
  const stops = build();
  const first = facts(lay(stops, 4.4, 1e-4));
  const edited = facts(lay(stops, 4.8, 1e-4));
  assert.notDeepEqual(edited, first);
  assert.deepEqual(edited, facts(lay(build(), 4.8, 1e-4)));
  assert.deepEqual(facts(lay(stops, 4.4, 1e-4)), first);
  assert.deepEqual(facts(lay(build(), 4.4, 1e-4)), first);
});

/** How far a point is off a round body, metres. */
function gap({ at: center, axis, radius }: ILineStop.IRound, place: IAutoMovieVector3): number {
  const off: IAutoMovieVector3 = subtract(place, center);
  return length(axis ? addScaled(off, axis, -dot(off, axis)) : off) - radius;
}

/**
 * How far the corners between arcs lie from the shortest way over a body between the outer ends.
 *
 * On a cylinder it is a straight line of the unrolled side, on a ball a great circle.
 */
function bow(
  { at: center, axis, radius }: ILineStop.IRound, arcs: readonly IAutoMovieGeometryLineCourse.IContact[],
): number {
  const places: readonly IAutoMovieVector3[] = [arcs[0]!.from, ...arcs.map(({ to }) => to)]
    .map((place) => subtract(place, center));
  if (!axis) {
    const plane: IAutoMovieVector3 = normalize(cross(places[0]!, places.at(-1)!));
    return radius * Math.max(...places.map((place) => Math.abs(Math.asin(dot(plane, normalize(place))))));
  }
  const unrolled: readonly (readonly [number, number])[] = places.map((place, i) => [
    radius * arcs.slice(0, i).reduce((sum, { turn }) => sum + turn, 0), dot(place, axis),
  ]);
  const [from, to] = [unrolled[0]!, unrolled.at(-1)!];
  const [run, rise] = [to[0] - from[0], to[1] - from[1]];
  return Math.max(...unrolled.map(([x, y]) =>
    Math.abs((x - from[0]) * rise - (y - from[1]) * run) / Math.hypot(run, rise)));
}
