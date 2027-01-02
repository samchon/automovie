import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { asinBinary64, expBinary64 } from "../binary64/binary64Operations";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { preparePointSegmentLength } from "../segment-geometry/pointSegmentParameter";
import { distance } from "../vectors/vector3";
import type { ILineStop } from "./ILineStop";
import { hangSpan } from "./hangSpan";
import { hangSupportedSpan } from "./hangSupportedSpan";
import { hangingCurve } from "./hangingCurve";
import { layLine } from "./layLine";
import { lineMesh } from "./lineMesh";
import { tautLine } from "./tautLine";

const at = (x: number, y: number, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
const point = (x: number, y: number, z: number = 0): ILineStop => ({ type: "point", at: at(x, y, z) });
const AXIS: IAutoMovieVector3 = at(0, 0, 1);
const disc = (
  x: number, y: number, radius: number, side: IAutoMovieVector3 | null, axis: IAutoMovieVector3 | null = AXIS,
): ILineStop => ({ type: "round", at: at(x, y), radius, axis, side });
const along = (points: readonly IAutoMovieVector3[]): number =>
  points.reduce((sum, each, i) => (i ? sum + distance(points[i - 1]!, each) : 0), 0);

describe("the tight way of a line", (): void => {
  // Tangents of sqrt(1 - 0.25) on both sides and 60 degrees between them.
  const over: number = 2 * Math.sqrt(0.75) + 0.5 * (Math.PI / 3);

  test("runs over a cylinder and a sphere on the stated side", (): void => {
    for (const axis of [AXIS, null]) for (const y of [1, -1]) {
      const { length, pieces } = tautLine([point(-1, 0), disc(0, 0, 0.5, at(0, y), axis), point(1, 0)]);
      assert.ok(nclose(length, over, 1e-12), `${length}`);
      assert.equal(pieces.length, 3);
      assert.ok(vclose(pieces[1]!.from, at(-0.25, y * Math.sqrt(0.1875)), 1e-12));
      assert.ok(vclose(pieces[1]!.to, at(0.25, y * Math.sqrt(0.1875)), 1e-12));
    }
  });

  test("leaves a body alone that it clears on its side, and goes round it on the other", (): void => {
    const line = (side: IAutoMovieVector3 | null) =>
      tautLine([point(-1, 0.6), disc(0, 0, 0.5, side), point(1, 0.6)]).length;
    assert.equal(line(at(0, 1)), 2);
    assert.equal(line(null), 2);
    // Below the disc each tangent meets it past its lowest point's side.
    const reach: number = Math.hypot(1, 0.6);
    const turn: number = 2 * Math.PI - 2 * Math.acos(0.5 / reach) - 2 * Math.atan2(1, 0.6);
    assert.ok(nclose(line(at(0, -1)), 2 * Math.sqrt(reach ** 2 - 0.25) + 0.5 * turn, 1e-12));
  });

  test("climbs along a cylinder evenly with its length", (): void => {
    const { length, pieces } = tautLine([point(-1, 0, 0), disc(0, 0, 0.5, at(0, 1)), point(1, 0, 3)]);
    assert.ok(nclose(length, Math.hypot(over, 3), 1e-12));
    assert.ok(nclose(pieces[1]!.from.z, 3 * Math.sqrt(0.75) / over, 1e-12));
  });

  test("keeps every drawn edge outside the wrap radius on both sides of a sphere or a cylinder", (): void => {
    const origin: IAutoMovieVector3 = at(0, 0);
    for (const [radius, rise, within, axis] of [
      [0.5, 0, 1e-3, null], [0.5, 0, 1e-3, AXIS], [0.5, 3, 1e-3, AXIS],
      [0.001, 0, 1e-3, null], [20, 4, 1e-4, AXIS],
    ] as const) for (const side of [1, -1]) {
      const stops: ILineStop[] = [
        point(-2 * radius, 0), disc(0, 0, radius, at(0, side), axis), point(2 * radius, 0, rise),
      ];
      const { points, taut, bars } = layLine(stops, null, within);
      const tight = tautLine(stops);
      const arc = tight.pieces[1]!;
      assert.equal(taut, tight.length);
      assert.deepEqual(points[1], arc.from);
      assert.deepEqual(points.at(-2), arc.to);
      const transverse = points.map(({ x, y }) => at(x, y));
      for (let i: number = 1; i < points.length; ++i) {
        const gap: number = preparePointSegmentLength(transverse[i - 1]!, transverse[i]!)(origin) - radius;
        assert.ok(gap >= -1e-12, `radius ${radius}, axial rise ${rise}, edge ${i}, gap ${gap}`);
        if (i + 1 === points.length) continue;
        assert.ok(side * points[i]!.y > 0);
        assert.ok(distance(origin, transverse[i]!) <= radius + within);
      }
      // Only assembly asks for mass bars. Their chord ends stay on the
      // original curve while the drawing is identical in a posed read.
      const rest = layLine(stops, null, within, undefined, true);
      assert.equal(bars, undefined);
      assert.deepEqual(rest.points, points);
      assert.ok(rest.bars && along(rest.bars) < taut && along(points) > taut);
      for (const { x, y } of rest.bars.slice(1, -1))
        assert.ok(nclose(distance(origin, at(x, y)), radius, 1e-12));
    }
  });

  test("omits a round guide with an inside neighbour without splitting its free stretch", (): void => {
    for (const axis of [AXIS, null]) for (const radius of [0.125, 2]) {
      for (const sign of [1, -1]) for (const xs of [[-0.5, 2], [2, -0.5]] as const) {
        const a = point(xs[0] * radius, 0);
        const b = point(xs[1] * radius, 0);
        const guide = disc(0, 0, radius, at(0, sign), axis);
        for (const length of [null, 3 * radius]) {
          const omitted = layLine([a, b], length, 1e-4);
          const passed = layLine([a, guide, b], length, 1e-4, [1]);
          assert.deepEqual(passed, omitted);
          assert.ok(nclose(passed.taut, 2.5 * radius, 1e-12));
          if (length !== null) assert.ok(passed.points.some(({ y }) => y < 0));
        }
      }
    }
  });

  test("orients a held end on a round guide along its contact tangent in both directions", (): void => {
    const misses: string[] = [];
    for (const axis of [AXIS, null]) for (const radius of [0.125, 2]) {
      for (const sign of [1, -1]) for (const x of [1, -1]) {
        const held = point(x * radius, 0);
        const free = point(-x * 2 * radius, 0);
        const guide = disc(0, 0, radius, at(0, sign), axis);
        const outward = layLine([held, guide, free], null, 1e-4);
        const inward = layLine([free, guide, held], null, 1e-4);
        // A 120 degree arc and a tangent opposite a right triangle of hypotenuse 2r.
        const expected: number = radius * (2 * Math.PI / 3 + Math.sqrt(3));
        for (const line of [outward, inward]) assert.ok(nclose(line.taut, expected, 1e-12));
        if (!vclose(outward.from, at(0, sign), 1e-12) || !vclose(inward.to, at(0, -sign), 1e-12))
          misses.push(JSON.stringify({ axis, radius, sign, x, from: outward.from, to: inward.to }));
      }
    }
    assert.deepEqual(misses, []);
  });

  test("keeps the exit stretch off a round guide when it alone receives the slack", (): void => {
    const misses: string[] = [];
    for (const axis of [AXIS, null]) for (const radius of [0.125, 2]) {
      for (const sign of [1, -1]) for (const x of [1, -1]) {
        const stops = [
          point(-2 * x * radius, 0), disc(0, 0, radius, at(0, sign), axis), point(2 * x * radius, 0),
        ];
        const tight = layLine(stops, null, 1e-4);
        const hanging = layLine(stops, tight.taut + radius / 2, 1e-4, [1]);
        const points = hanging.points;
        const edge: number = tight.points.length - 2;
        assert.equal(hanging.taut, tight.taut);
        assert.deepEqual(points.slice(0, edge + 1), tight.points.slice(0, edge + 1));
        assert.deepEqual(points.at(-1), tight.points.at(-1));
        assert.ok(along(points.slice(edge)) > along(tight.points.slice(edge)));
        for (const line of [tight, hanging]) {
          let gap: number = Infinity;
          for (let i: number = edge; i + 1 < line.points.length; ++i) {
            const nearest = preparePointSegmentLength(line.points[i]!, line.points[i + 1]!);
            gap = Math.min(gap, nearest(at(0, 0)) - radius);
          }
          if (gap < -1e-12)
            misses.push(JSON.stringify({ axis, radius, sign, x, gap, slack: line === hanging }));
        }
      }
    }
    assert.deepEqual(misses, []);
  });

  test("follows the contact tangent at two held ends including a climbing half turn", () => {
    const misses: string[] = [];
    for (const axis of [AXIS, null]) for (const radius of [0.125, 2]) {
      for (const side of [1, -1]) for (const x of [1, -1]) for (const rise of axis ? [0, 2 * radius, -radius] : [0]) {
        const stops = [point(-x * radius, 0), disc(0, 0, radius, at(0, side), axis), point(x * radius, 0, rise)];
        const line = layLine(stops, null, 1e-4);
        const run = Math.PI * radius;
        const length = Math.sqrt(run * run + rise * rise);
        const up = rise / length;
        const across = side * run / length;
        if (!nclose(line.taut, length, 1e-12) ||
            !vclose(line.from, at(0, across, up), 1e-12) || !vclose(line.to, at(0, -across, up), 1e-12))
          misses.push(JSON.stringify({ axis, radius, side, x, rise, from: line.from, to: line.to, taut: line.taut }));
      }
    }
    assert.deepEqual(misses, []);
  });

  test("leaves a round support at the crown on a catenary of known length in either direction", () => {
    const misses: string[] = [];
    for (const axis of [AXIS, null]) for (const radius of [0.125, 2]) for (const x of [1, -1]) {
      const first = point(-x * 2 * radius, 0);
      const crown = at(0, radius);
      const guide = disc(0, 0, radius, at(0, 1), axis);
      // The tight approach is sqrt(3) R and the arc to the crown is pi R / 6.
      // From there y = R cosh(x/R) has height 5R/4, arc length 3R/4
      // and slope 3/4 at x = R log(2), giving a 4:3 tangent.
      const last = point(x * radius * Math.LN2, 5 * radius / 4);
      const length = radius * (Math.sqrt(3) + Math.PI / 6 + 3 / 4);
      for (const reverse of [false, true]) {
        const stops = reverse ? [last, guide, first] : [first, guide, last];
        const line = layLine(stops, length, 1e-4, [reverse ? 0 : 1]);
        const tangent = reverse ? line.from : line.to;
        const expected = reverse ? at(-x * 4 / 5, -3 / 5) : at(x * 4 / 5, 3 / 5);
        const gap = Math.min(...line.points.map((p) => distance(p, crown)));
        if (!vclose(tangent, expected, 1e-4 / radius) || gap > 1e-4 / 8)
          misses.push(JSON.stringify({ axis, radius, x, reverse, tangent, expected, gap }));
      }
    }
    assert.deepEqual(misses, []);
  });

  test("meets a previously clear support when slack alone brings the line down", () => {
    const misses: string[] = [];
    for (const axis of [AXIS, null]) for (const radius of [0.125, 2]) {
      const a = point(-radius, 1.5 * radius);
      const b = point(radius, 1.5 * radius);
      const stops = [a, disc(0, 0, radius, at(0, 1), axis), b];
      const straight = layLine([a, b], null, 1e-4);
      assert.deepEqual(layLine(stops, null, 1e-4), straight);
      assert.deepEqual(layLine(stops, 2 * radius, 1e-4), straight);
      // The unsupported curve has length 2 R sinh(1). Its lowest point
      // is at (2.5 - cosh(1)) R, below the top of the support.
      const length = radius * (Math.E - 1 / Math.E);
      const clearance = (points: readonly IAutoMovieVector3[]) => {
        let gap = Infinity;
        for (let i = 1; i < points.length; ++i)
          gap = Math.min(gap, preparePointSegmentLength(points[i - 1]!, points[i]!)(at(0, 0)) - radius);
        return gap;
      };
      const unsupported = layLine([a, b], length, 1e-4);
      assert.ok(clearance(unsupported.points) < 0);
      for (const hangs of [undefined, [1]]) {
        const line = layLine(stops, length, 1e-4, hangs);
        assert.equal(line.taut, straight.taut);
        assert.deepEqual(line.points[0], straight.points[0]);
        assert.deepEqual(line.points.at(-1), straight.points.at(-1));
        assert.ok(along(line.points) > line.taut);
        const gap = clearance(line.points);
        if (Math.abs(gap) > 1e-4 / 8) misses.push(JSON.stringify({ axis, radius, hangs, gap }));
      }
    }
    assert.deepEqual(misses, []);
  });

  test("keeps tangents at both ends when the support is tilted and translated", (): void => {
    const missed: string[] = [];
    const axis: IAutoMovieVector3 = at(0, 3 / 5, 4 / 5);
    // The crossing plane is spanned by X and the unit vector (0,4,-3)/5.
    const side: IAutoMovieVector3 = at(0, 4 / 5, -3 / 5);
    for (const radius of [0.125, 2]) for (const rise of [0, -2 * radius, 3 * radius]) {
      const a: ILineStop = point(-radius, 2 * radius, -radius);
      const b: ILineStop = point(radius, 2 * radius + rise * axis.y, -radius + rise * axis.z);
      const guide: ILineStop = { type: "round", axis, side, radius, at: at(0, 2 * radius, -radius) };
      const run: number = Math.PI * radius;
      const measure: number = Math.sqrt(run * run + rise * rise);
      const tangent = (sign: number): IAutoMovieVector3 => at(
        0, (run * side.y + sign * rise * axis.y) / measure, (run * side.z + sign * rise * axis.z) / measure,
      );
      for (const sign of [1, -1]) {
        const line = layLine(sign === 1 ? [a, guide, b] : [b, guide, a], null, 1e-4);
        const out: IAutoMovieVector3 = tangent(-sign);
        if (!nclose(line.taut, measure, 1e-12) || !vclose(line.from, tangent(sign), 1e-12) ||
          !vclose(line.to, at(0, -out.y, -out.z), 1e-12))
          missed.push(JSON.stringify({ radius, rise, sign, from: line.from, to: line.to, taut: line.taut }));
      }
    }
    assert.deepEqual(missed, []);
  });

  test("shares the hanging length between two newly supported legs without changing the free span selection", (): void => {
    const missed: string[] = [];
    for (const axis of [AXIS, null]) for (const radius of [0.125, 2]) {
      // The right leg runs from u=-ln(2) to ln(4) on y/R=4/5+cosh(u)-5/4.
      // Its length is 21R/8 and its outward tangent at the end is (8,15)/17.
      const x: number = (3 / 5 + 3 * Math.LN2) * radius;
      const y: number = (67 / 40) * radius;
      const guide: ILineStop = disc(0, 0, radius, at(0, 1), axis);
      const length: number = 2 * radius * (asinBinary64(3 / 5) + 21 / 8);
      for (const sign of [1, -1]) {
        const stops: ILineStop[] = [point(-sign * x, y), guide, point(sign * x, y)];
        const line = layLine(stops, length, 1e-4);
        assert.deepEqual(layLine(stops, length, 1e-4, [1]), line);
        assert.equal(line.taut, 2 * x);
        for (const side of [1, -1]) {
          const contact: IAutoMovieVector3 = at(side * 3 * radius / 5, 4 * radius / 5);
          const gap: number = Math.min(...line.points.map((p) => distance(p, contact)));
          const end: IAutoMovieVector3 = side === sign ? line.to : line.from;
          if (gap > 1e-4 / 8 || !vclose(end, at(sign * 8 / 17, side * sign * 15 / 17), 1e-4 / radius))
            missed.push(JSON.stringify({ radius, axis, sign, side, gap, end }));
        }
      }
    }
    assert.deepEqual(missed, []);
  });

  test("keeps the middle free stretch on two supports without moving the outer tangents", (): void => {
    const missed: string[] = [];
    for (const radius of [0.125, 2]) for (const sign of [1, -1]) {
      const stops: ILineStop[] = [
        point(-sign * 4 * radius, 0),
        disc(-sign * 2 * radius, 0, radius, at(0, 1)),
        disc(sign * 2 * radius, 0, radius, at(0, 1)),
        point(sign * 4 * radius, 0),
      ];
      // At x=±7R/5 the middle catenary has slope ±3/4. Its two tangencies
      // are 3R/5 inside the support axes and each free half has length 3a/4.
      const half: number = 7 * radius / 5;
      const a: number = half / Math.LN2;
      const length: number = 2 * (radius * (Math.sqrt(3) + Math.PI / 6 + asinBinary64(3 / 5)) + 3 * a / 4);
      const taut = layLine(stops, null, 1e-4);
      const line = layLine(stops, length, 1e-4, [1]);
      assert.equal(taut.taut, line.taut);
      assert.deepEqual(taut.from, line.from);
      assert.deepEqual(taut.to, line.to);
      for (const side of [1, -1]) {
        const center: IAutoMovieVector3 = at(side * 2 * radius, 0);
        const contact: IAutoMovieVector3 = at(side * half, 4 * radius / 5);
        const departure: number = Math.min(...line.points.map((p) => distance(p, contact)));
        let gap: number = Infinity;
        for (let i: number = 1; i < line.points.length; ++i)
          gap = Math.min(gap, preparePointSegmentLength(line.points[i - 1]!, line.points[i]!)(center) - radius);
        if (departure > 1e-4 / 8 || gap < -1e-4 / 16) missed.push(JSON.stringify({ radius, sign, side, departure, gap }));
      }
    }
    assert.deepEqual(missed, []);
  });

  test("a tangent divides two stretches at its point of contact and a positive gap leaves one", () => {
    for (const axis of [AXIS, null]) for (const sign of [1, -1]) {
      const over = (y: number) => tautLine([
        point(-sign * 2, y), disc(0, 0, 1, at(0, 1), axis), point(sign * 2, y),
      ]);
      const { pieces } = over(1);
      assert.deepEqual(pieces.map(({ type }) => type), ["span", "contact", "span"]);
      const middle = pieces[1]!;
      assert.ok(middle.type === "contact");
      assert.equal(middle.length, 0);
      assert.ok(vclose(middle.from, at(0, 1), 1e-15));
      assert.ok(vclose(middle.tangent(0), at(sign, 0), 1e-15));
      assert.deepEqual(over(1 + Number.EPSILON).pieces.map(({ type }) => type), ["span"]);
    }
  });

  test("hangs twice over a chain of three supports, whose middle one carries both runs", (): void => {
    const missed: string[] = [];
    for (const radius of [0.125, 2]) for (const sign of [1, -1]) for (const axis of [AXIS, null]) {
      const stops: ILineStop[] = [
        point(-sign * 6 * radius, 0),
        ...[-4, 0, 4].map((x) => disc(sign * x * radius, 0, radius, at(0, 1), axis)),
        point(sign * 6 * radius, 0),
      ];
      // Each run between two supports is the one over two supports above: half of it spans 7R/5 and
      // is 3a/4 long, and it leaves its supports 3R/5 inside their axes.
      const half: number = 7 * radius / 5;
      const a: number = half / Math.LN2;
      const length: number = 2 * radius * (Math.sqrt(3) + Math.PI / 6) + 4 * radius * asinBinary64(3 / 5) + 3 * a;
      const taut = layLine(stops, null, 1e-4);
      const line = layLine(stops, length, 1e-4, [1, 2]);
      assert.equal(taut.taut, line.taut);
      assert.ok(nclose(taut.taut, 2 * radius * (Math.sqrt(3) + Math.PI / 6) + 8 * radius, 1e-12 * radius));
      assert.deepEqual([line.from, line.to], [taut.from, taut.to]);
      for (const middle of [-2, 2]) {
        const low: IAutoMovieVector3 = at(middle * radius, 4 * radius / 5 - a / 4);
        const near = (place: IAutoMovieVector3): number => {
          let gap: number = Infinity;
          for (let i: number = 1; i < line.points.length; ++i)
            gap = Math.min(gap, preparePointSegmentLength(line.points[i - 1]!, line.points[i]!)(place));
          return gap;
        };
        // The lowest place lies a (5/4 - 1) below both contacts.
        if (near(low) > 1e-4) missed.push(JSON.stringify({ radius, sign, axis, middle, low: near(low) }));
        for (const side of [-1, 1]) {
          const contact: IAutoMovieVector3 = at(middle * radius + side * half, 4 * radius / 5);
          const departure: number = Math.min(...line.points.map((p) => distance(p, contact)));
          const clear: number = near(at((middle + 2 * side) * radius, 0)) - radius;
          if (departure > 1e-4 / 8 || clear < -1e-4 / 16) missed.push(JSON.stringify({ radius, sign, axis, middle, side, departure, clear }));
        }
      }
    }
    assert.deepEqual(missed, []);
  });

  test("bounds actual catenary chord deviation including the horizontal middle chord", (): void => {
    const missed: string[] = [];
    for (const scale of [1, 0.125, 2]) {
      // y=a(cosh(x/a)-cosh(0.3)) over [-0.3a, 0.3a]. The low point is on
      // the symmetry axis and the nearest segment there is the central chord.
      const a: number = 0.1999 * scale;
      const within: number = 0.001 * scale;
      const exp: number = expBinary64(0.3);
      const low: IAutoMovieVector3 = at(0, a * (1 - (exp + 1 / exp) / 2));
      const length: number = a * (exp - 1 / exp);
      const { points } = hangSpan(at(-0.3 * a, 0), at(0.3 * a, 0), length, within);
      let miss: number = Infinity;
      for (let i: number = 1; i < points.length; ++i)
        miss = Math.min(miss, preparePointSegmentLength(points[i - 1]!, points[i]!)(low));
      if (miss > within) missed.push(JSON.stringify({ scale, miss, within }));
    }
    assert.deepEqual(missed, []);
  });

  test("separates two tilted guides that first meet the same hanging run", (): void => {
    const failures: string[] = [];
    const side: IAutoMovieVector3 = at(0, 4 / 5, -3 / 5);
    const axis: IAutoMovieVector3 = at(0, 3 / 5, 4 / 5);
    for (const radius of [0.125, 2]) for (const sign of [1, -1]) {
      const h: number = 3 * radius / 2;
      const a = point(-sign * 4 * radius, h);
      const b = point(sign * 4 * radius, h);
      const route = [a, disc(-sign * h, 0, radius, side, axis), disc(sign * h, 0, radius, side, axis), b];
      // Project onto the plane of X and the support normal. The straight line
      // clears by R/5. At x=±3R/2 the free catenary is below the tops of both.
      const projected = (p: IAutoMovieVector3): IAutoMovieVector3 => at(p.x, p.y * side.y + p.z * side.z);
      const exp: number = expBinary64(3 / 4);
      const length: number = 8 * radius * (exp - 1 / exp) / (3 / 2);
      const tight = layLine(route, null, 1e-4);
      const free = layLine([a, b], length, 1e-4);
      const supported = layLine(route, length, 1e-4);
      assert.deepEqual(layLine(route, length, 1e-4, [1]), supported);
      assert.deepEqual(tight, layLine([a, b], null, 1e-4));
      assert.equal(supported.taut, tight.taut);
      assert.deepEqual(supported.points[0], a.at);
      assert.deepEqual(supported.points.at(-1), b.at);
      assert.ok(along(supported.points) > tight.taut);
      for (const x of [-h, h]) {
        const gap = (points: readonly IAutoMovieVector3[]): number => {
          const outline: IAutoMovieVector3[] = points.map(projected);
          let least: number = Infinity;
          for (let i: number = 1; i < outline.length; ++i)
            least = Math.min(least, preparePointSegmentLength(outline[i - 1]!, outline[i]!)(at(x, 0)));
          return least - radius;
        };
        assert.ok(gap(free.points) < 0);
        const clearance: number = gap(supported.points);
        if (Math.abs(clearance) > 1e-4 / 8) failures.push(JSON.stringify({ sign, radius, x, clearance }));
      }
    }
    assert.deepEqual(failures, []);
  });

  test("crosses between two bodies that follow each other", (): void => {
    // Two equal discs passed on opposite sides: the crossing tangent of 2 m between the centres.
    const { length } = tautLine([
      point(-3, 0.5), disc(-1, 0, 0.5, at(0, 1)), disc(1, 0, 0.5, at(0, -1)), point(3, -0.5),
    ]);
    // Half a crossing tangent and the radius make a right angle under the half distance of 1 m.
    assert.ok(nclose(length, 4 + 2 * Math.sqrt(0.75) + 2 * 0.5 * (Math.PI / 6), 1e-10), `${length}`);
    // And one belt side over both, which touches each in one point.
    assert.ok(nclose(tautLine([
      point(-3, 0), disc(-1, 0, 0.5, at(0, 1)), disc(1, 0, 0.5, at(0, 1)), point(3, 0),
    ]).length, 2 + 2 * Math.sqrt(3.75) + 2 * 0.5 * Math.asin(0.25), 1e-10));
  });
});

describe("a line that is longer than its way", (): void => {
  test("solves the hanging curve from a tight one to a thousandfold length", (): void => {
    for (let ratio: number = 1.0001; ratio < 1000; ratio *= 1.1) {
      const x: number = hangingCurve(ratio);
      assert.ok(Math.abs(Math.sinh(x) / x - ratio) <= 1e-11 * ratio, `${ratio}: ${x}`);
    }
    const root: number = hangingCurve(1.25);
    assert.ok(nclose(Math.sinh(root) / root, 1.25, 1e-11));
    assert.ok(nclose(root, 1.182726, 1e-6));
    assert.equal(hangingCurve(1), 0);
  });

  test("hangs 2.5 m of rope 0.664 m deep over 2 m", (): void => {
    const { points, from, to } = hangSpan(at(-1, 3), at(1, 3), 2.5, 1e-7);
    assert.ok(nclose(3 - Math.min(...points.map(({ y }) => y)), 0.664, 1e-3));
    assert.ok(nclose(along(points), 2.5, 1e-5));
    assert.ok(nclose(from.y, -to.y, 1e-12) && from.y < 0);
  });

  test("keeps its length between ends of two heights, and folds under one place", (): void => {
    const { points } = hangSpan(at(0, 0), at(1, 2, 1), 4, 1e-7);
    assert.ok(nclose(along(points), 4, 1e-5));
    assert.ok(vclose(points.at(-1)!, at(1, 2, 1), 0));
    const folded = hangSpan(at(0, 0), at(0, 2), 4, 1e-3).points;
    assert.deepEqual(folded, [at(0, 0), at(0, -1), at(0, 2)]);
  });

  test("is straight at its exact length, and hangs in the stretches that take its slack", (): void => {
    const stops: ILineStop[] = [point(0, 2), point(1, 2), point(3, 2)];
    assert.deepEqual(layLine(stops, 3, 1e-3).points, [at(0, 2), at(1, 2), at(3, 2)]);
    const [all, last] = [layLine(stops, 3.3, 1e-6), layLine(stops, 3.3, 1e-6, [1])];
    for (const { points, taut } of [all, last]) {
      assert.equal(taut, 3);
      assert.ok(nclose(along(points), 3.3, 1e-4));
      assert.ok(points.some((each) => vclose(each, at(1, 2), 0)));
    }
    assert.ok(all.points.some(({ x, y }) => x < 1 && y < 2));
    assert.ok(last.points.every(({ x, y }) => x > 1 || y === 2));
  });
});

test("a bent line is drawn as one closed surface of its section", (): void => {
  const { points } = layLine([point(-1, 0), disc(0, 0, 0.5, at(0, 1)), point(1, 0)], null, 1e-4);
  const pathLength: number = along(points);
  // The round section uses the fewest quarter splits whose chord error is <= 1 mm and turn <= 20 degrees.
  const radius: number = 0.02;
  let sides: number = 4;
  while (radius * (1 - Math.cos(Math.PI / sides)) > 0.001 || 360 / sides > 20) sides += 4;
  assert.equal(sides, 20);
  const inscribed: number = 0.5 * sides * radius * radius * Math.sin((2 * Math.PI) / sides);
  for (const [section, area] of [
    [radius, inscribed],
    [{ width: 0.05, thickness: 0.004, across: AXIS }, 0.05 * 0.004],
  ] as const) {
    const mesh: IAutoMovieMesh = lineMesh(points, section);
    const topology = inspectMeshTopology(mesh, weldMeshCorners(mesh, "line"));
    assert.ok(topology.watertight && !topology.degenerate);
    const volume: number = area * pathLength;
    assert.ok(topology.volume <= volume * (1 + 1e-9) && topology.volume > volume * (1 - 1e-9), `${topology.volume / volume}`);
    assert.equal(mesh.normals!.length, mesh.positions.length);
  }
});

test("hanging contact solves stop at the requested tolerance with prepared support geometry", (): void => {
  // Single support: count end-point reads through extendContact probes.
  const probeCount = (within: number): { readonly reads: number; readonly gap: number } => {
    let reads: number = 0;
    const radius: number = 0.5;
    const endPos: IAutoMovieVector3 = {
      get x(): number {
        ++reads;
        return radius * Math.LN2;
      },
      y: (5 * radius) / 4,
      z: 0,
    };
    const stops: ILineStop[] = [
      point(-2 * radius, 0),
      disc(0, 0, radius, at(0, 1)),
      { type: "point", at: endPos },
    ];
    const length: number = radius * (Math.sqrt(3) + Math.PI / 6 + 3 / 4);
    const line = layLine(stops, length, within, [1]);
    const gap: number = Math.min(...line.points.map((p) => distance(p, at(0, radius))));
    return { reads, gap };
  };
  const coarse = probeCount(1e-4);
  const fine = probeCount(1e-6);
  assert.ok(coarse.gap <= 1e-4, `coarse gap ${coarse.gap}`);
  assert.ok(fine.gap <= 1e-6, `fine gap ${fine.gap}`);
  // Old 53-iteration bisection did >100 reads of end.x per single support.
  assert.ok(coarse.reads <= 40, `coarse single-support reads ${coarse.reads}`);
  assert.ok(fine.reads <= 55, `fine single-support reads ${fine.reads}`);

  // Two supports: fixed body normals/centers prepared once and outer loop converges in few rounds.
  const radius: number = 0.5;
  const half: number = (7 * radius) / 5;
  const a: number = half / Math.LN2;
  const baseStops: ILineStop[] = [
    point(-4 * radius, 0),
    disc(-2 * radius, 0, radius, at(0, 1)),
    disc(2 * radius, 0, radius, at(0, 1)),
    point(4 * radius, 0),
  ];
  const taut = tautLine(baseStops);
  const middleSpan = taut.pieces[2]!;
  assert.equal(middleSpan.type, "span");
  let bodyAtReads: number = 0;
  let radiusReads: number = 0;
  const countedDisc = (cx: number): ILineStop.IRound => {
    const center: IAutoMovieVector3 = at(cx, 0);
    return {
      type: "round",
      get at(): IAutoMovieVector3 {
        ++bodyAtReads;
        return center;
      },
      get radius(): number {
        ++radiusReads;
        return radius;
      },
      axis: AXIS,
      side: at(0, 1),
    };
  };
  const middleBudget: number =
    2 * (radius * asinBinary64(3 / 5) + (3 * a) / 4);
  const sections = hangSupportedSpan(
    middleSpan,
    middleBudget,
    1e-4,
    countedDisc(-2 * radius),
    countedDisc(2 * radius),
  );
  const freeSpan = sections.find((s): s is Exclude<typeof s, { type: "contact" }> => !("type" in s))!;
  const departure: number = distance(freeSpan.points.at(-1)!, at(half, (4 * radius) / 5));
  assert.ok(departure <= 1e-4 / 8, `two-support departure ${departure}`);
  // Old 53-step outer loop called roundDistance(body) on every step (>40 reads of body.at).
  assert.ok(bodyAtReads <= 6, `two-support body.at reads ${bodyAtReads}`);
  assert.ok(radiusReads <= 20, `two-support radius reads ${radiusReads}`);
});

test("tautLine sweeps a single drum once and scans chains of missed drums linearly", (): void => {
  // Single round drum: one sweep suffices (closed-form answer).
  let singleTouches: number = 0;
  const singleDrum: ILineStop = {
    type: "round",
    at: at(0, 0),
    get radius(): number {
      ++singleTouches;
      return 0.5;
    },
    axis: AXIS,
    side: at(0, 1),
  };
  const one = tautLine([point(-1, 0), singleDrum, point(1, 0)]);
  assert.ok(nclose(one.length, 2 * Math.sqrt(0.75) + 0.5 * (Math.PI / 3), 1e-12));
  // touchRound reads radius a fixed number of times in one sweep; a second sweep doubles it.
  const oneSweepReads: number = singleTouches;
  assert.ok(oneSweepReads <= 6, `single drum read radius ${oneSweepReads} times`);

  // Chain of 24 missed cylinders: linear stop reads instead of quadratic beside() scans.
  let typeReads: number = 0;
  const missed: ILineStop[] = [
    point(-20, 2),
    ...Array.from({ length: 24 }, (_, i): ILineStop => ({
      get type(): "round" {
        ++typeReads;
        return "round";
      },
      at: at(-12 + i, 0),
      radius: 0.4,
      axis: AXIS,
      side: at(0, 1),
    })),
    point(20, 2),
  ];
  const straight = tautLine(missed);
  assert.equal(straight.length, 40);
  assert.ok(typeReads <= 24 * 6, `24 missed drums read type ${typeReads} times`);

  // Positive control: two active drums still iterate to exact crossing tangent length.
  const two = tautLine([
    point(-3, 0.5),
    disc(-1, 0, 0.5, at(0, 1)),
    disc(1, 0, 0.5, at(0, -1)),
    point(3, -0.5),
  ]);
  assert.ok(nclose(two.length, 4 + 2 * Math.sqrt(0.75) + 2 * 0.5 * (Math.PI / 6), 1e-10));
});

test("tautLine lays a drum again only when a place beside it has moved", (): void => {
  const counted = (x: number, y: number): { readonly stop: ILineStop; readonly reads: () => number } => {
    let reads: number = 0;
    return {
      stop: {
        type: "round",
        at: at(x, y),
        get radius(): number {
          ++reads;
          return 0.5;
        },
        axis: AXIS,
        side: at(0, 1),
      },
      reads: () => reads,
    };
  };
  // Two drums far below the line, between two ends: nothing beside them ever moves.
  const [alone, beside] = [counted(5, -3), counted(8, -3)];
  tautLine([point(3, -0.5), alone.stop, beside.stop, point(10, -0.5)]);
  const [first, second] = [counted(5, -3), counted(8, -3)];
  const crossed = counted(-1, 0);
  const line = tautLine([
    point(-3, 0.5),
    crossed.stop,
    disc(1, 0, 0.5, at(0, -1)),
    point(3, -0.5),
    first.stop,
    second.stop,
    point(10, -0.5),
  ]);
  // The crossing drums take several turns, and the two missed ones are laid as often as alone.
  assert.ok(crossed.reads() > alone.reads(), `${crossed.reads()} reads of a drum that moves`);
  assert.equal(first.reads(), alone.reads());
  assert.equal(second.reads(), beside.reads());
  assert.ok(nclose(line.length, 4 + 2 * Math.sqrt(0.75) + 2 * 0.5 * (Math.PI / 6) + 7, 1e-10), `${line.length}`);
});

test("Certify a recurrence for uniformly spaced hanging line heights", (): void => {
  const directY = (
    start: IAutoMovieVector3,
    end: IAutoMovieVector3,
    length: number,
    within: number,
  ): readonly number[] => {
    const dx: number = end.x - start.x;
    const rise: number = end.y - start.y;
    const dz: number = end.z - start.z;
    const wide: number = Math.hypot(dx, dz);
    const flat: number = Math.sqrt((length - rise) * (length + rise));
    const half: number = hangingCurve(flat / wide, Math.max(Number.EPSILON, within / (32 * length)));
    const size: number = wide / (2 * half);
    const middle: number = Math.asinh(rise / flat);
    const first: number = middle - half;
    const stepBound: number = Math.sqrt((8 * within) / size);
    const step: number = Math.min(0.5, stepBound * expBinary64(-Math.min(0.5, stepBound) / 4));
    const count: number = Math.max(1, Math.ceil((2 * half) / step));
    const ys: number[] = [start.y];
    for (let i: number = 1; i < count; ++i) {
      const s: number = (2 * half * i) / count;
      ys.push(start.y + 2 * size * Math.sinh(first + s / 2) * Math.sinh(s / 2));
    }
    ys.push(end.y);
    return ys;
  };

  const cases: readonly { readonly name: string; readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3; readonly length: number; readonly within: number }[] = [
    { name: "flat-8", start: at(0, 0), end: at(10, 0), length: 10.0005, within: 1e-4 },
    { name: "moderate-16", start: at(0, 0), end: at(10, 2), length: 13, within: 2e-3 },
    { name: "steep-long", start: at(0, 0), end: at(4, 3), length: 12, within: 5e-4 },
    { name: "very-slack", start: at(0, 0), end: at(1, 0), length: 8, within: 1e-3 },
  ];

  for (const { name, start, end, length, within } of cases) {
    const span = hangSpan(start, end, length, within);
    const expected = directY(start, end, length, within);
    assert.equal(span.points.length, expected.length, name);
    let maxErr: number = 0;
    for (let i: number = 0; i < expected.length; ++i) {
      const err: number = Math.abs(span.points[i]!.y - expected[i]!);
      if (err > maxErr) maxErr = err;
    }
    assert.ok(maxErr <= within * 1e-3 + 1e-12, `${name}: maxErr=${maxErr} vs within=${within}`);
  }
});
