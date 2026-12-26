import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { preparePointSegmentLength } from "../segment-geometry/pointSegmentParameter";
import { distance } from "../vectors/vector3";
import type { ILineStop } from "./ILineStop";
import { hangSpan } from "./hangSpan";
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
  for (const [section, area] of [
    [0.02, Math.PI * 0.02 ** 2],
    [{ width: 0.05, thickness: 0.004, across: AXIS }, 0.05 * 0.004],
  ] as const) {
    const mesh: IAutoMovieMesh = lineMesh(points, section);
    const topology = inspectMeshTopology(mesh, weldMeshCorners(mesh, "line"));
    assert.ok(topology.watertight && !topology.degenerate);
    // A polygon of the round section holds less than the circle, and the mitres nothing more.
    const volume: number = area * along(points);
    assert.ok(topology.volume <= volume * (1 + 1e-9) && topology.volume > 0.9 * volume, `${topology.volume / volume}`);
    assert.equal(mesh.normals!.length, mesh.positions.length);
  }
});
