import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { roundHumanJaw } from "./roundHumanJaw";

const OVER = 1.3;

/** A section of 100 mm to a bone: level up to the border, on by a lean, and round an own bend of a radius a few millimetres past it into the upright. */
function section(lean: number, past: number, radius: number) {
  const a = AutoMovieGeometryMath.radians(lean);
  return (place: number): AutoMovieVector3Tuple => {
    const far = 100 * (place - OVER);
    if (far <= 0) return [0, 0, far];
    if (far <= past) return [0, far * AutoMovieGeometryMath.sin(a), far * AutoMovieGeometryMath.cos(a)];
    const turn = Math.min(Math.PI / 2 - a, (far - past) / radius);
    const rest = far - past - turn * radius;
    return [0, past * AutoMovieGeometryMath.sin(a) + radius * (AutoMovieGeometryMath.cos(a) - AutoMovieGeometryMath.cos(a + turn)) + rest,
      past * AutoMovieGeometryMath.cos(a) + radius * (AutoMovieGeometryMath.sin(a + turn) - AutoMovieGeometryMath.sin(a))];
  };
}

function round(read: (place: number) => AutoMovieVector3Tuple, room = 30) {
  return roundHumanJaw(read, [OVER, OVER + 0.12], { border: [0, 0, 0], way: [0, 0, 1], room, back: (far) => OVER - far / 100 })!;
}

/** Degrees by which the skin turns over every 3 mm. */
function turnsOf(read: (place: number) => AutoMovieVector3Tuple): number[] {
  const line = [read(1)];
  for (let p = 1; p < 1.6; p += 1e-4) if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(read(p), line.at(-1)!)) >= 3) line.push(read(p));
  const ways = line.slice(1).map((point, i) => AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, line[i]!))!);
  return ways.slice(1).map((way, i) => AutoMovieGeometryMath.acos(Math.min(1, AutoMovieGeometrySolidVector.dot(way, ways[i]!))) * 180 / Math.PI);
}

test.each([[17, 3, 4], [17, 5, 4], [0, 2, 3], [40, 1, 5]])("a border that leans by %i and bends %i mm past the floor with a radius of %i mm becomes one round", (lean, past, radius) => {
  const read = section(lean, past, radius);
  const edge = round(read);
  // The skin itself has an edge there, which a round on the end of the floor leaves.
  assert.ok(Math.max(...turnsOf(read)) > 29);
  const drawn = (p: number) => p > edge.from && p < edge.to ? edge.at(p) : read(p);
  const turns = turnsOf(drawn);
  // A circle of 7 mm turns by 24.7 degrees over a chord of 3 mm.
  assert.ok(Math.max(...turns) < 29, turns.map((turn) => turn.toFixed(1)).join(" "));
  assert.ok(turns.reduce((sum, turn) => sum + turn, 0) > 85);
  for (const p of [edge.from, edge.to]) {
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(edge.at(p), read(p))) < 1e-9);
    const [a, b] = [AutoMovieGeometrySolidVector.sub(drawn(p), drawn(p - 1e-6)), AutoMovieGeometrySolidVector.sub(drawn(p + 1e-6), drawn(p))];
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.unit(a)!, AutoMovieGeometrySolidVector.unit(b)!)) < 1e-3);
  }
});

test("a skin that runs on straight or is rounder than asked keeps its places", () => {
  assert.equal(round((p) => [0, 0, 100 * (p - OVER)]), undefined);
  const wide = section(0, 0, 20);
  const edge = round(wide);
  for (let p = edge.from; p <= edge.to; p += 0.002) assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(edge.at(p), wide(p))) < 0.5);
});

test("the round never begins farther back than the floor has room", () => {
  const edge = round(section(30, 8, 3), 2);
  assert.ok(edge.from >= OVER - 0.02 - 1e-9);
});

test.each([8, 16])("the two tangents of %i jaw rounds read each section once", (count) => {
  let probes = 0;
  let places = 0;
  for (let i = 0; i < count; ++i) {
    // Alternate a vertical cheek at the full reach with a gentler
    // corner whose contact falls strictly inside the interval.
    const skin = i % 2 ? section(17, 3, 4) : section(20, 15, 5);
    const seen = new Set<number>();
    const edge = round((place) => {
      ++probes;
      seen.add(place);
      return skin(place);
    });
    places += seen.size;
    const expected = round(skin);
    assert.equal(edge.from, expected.from);
    assert.equal(edge.to, expected.to);
    for (const q of [0, 0.25, 0.5, 0.75, 1]) {
      const p = edge.from + q * (edge.to - edge.from);
      assert.deepEqual(edge.at(p), expected.at(p));
    }
  }
  // Two tangent samples at the limit, two at each contact. When
  // the limit is the upper contact the same pair serves both.
  assert.ok(places > 0 && probes <= places && probes <= 5 * count, JSON.stringify({ probes, places }));
});
