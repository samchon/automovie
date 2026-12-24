import assert from "node:assert/strict";
import { test } from "vitest";

import { closestPointOnTriangle } from "../../internal/triangle-geometry/closestPointOnTriangle";
import { AutoMovieGeometryMeshReduction } from "./AutoMovieGeometryMeshReduction";

/** A closed ball of rings and spokes with a pole at each end. */
function ball(radius: number, rings: number, spokes: number): { positions: number[]; indices: number[] } {
  const positions: number[] = [0, radius, 0];
  for (let i: number = 1; i < rings; ++i)
    for (let k: number = 0; k < spokes; ++k) {
      const down: number = i / rings * Math.PI;
      const round: number = k / spokes * 2 * Math.PI;
      positions.push(radius * Math.sin(down) * Math.cos(round), radius * Math.cos(down), radius * Math.sin(down) * Math.sin(round));
    }
  positions.push(0, -radius, 0);
  const last: number = positions.length / 3 - 1;
  const at = (ring: number, spoke: number): number => 1 + ring * spokes + spoke % spokes;
  const indices: number[] = [];
  for (let k: number = 0; k < spokes; ++k) {
    indices.push(0, at(0, k + 1), at(0, k));
    for (let i: number = 0; i < rings - 2; ++i)
      indices.push(at(i, k), at(i, k + 1), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
    indices.push(last, at(rings - 2, k), at(rings - 2, k + 1));
  }
  return { positions, indices };
}

/** A flat sheet of unit squares, open all round. */
function sheet(side: number): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  for (let i: number = 0; i <= side; ++i) for (let k: number = 0; k <= side; ++k) positions.push(i, 0, k);
  const indices: number[] = [];
  for (let i: number = 0; i < side; ++i)
    for (let k: number = 0; k < side; ++k) {
      const a: number = i * (side + 1) + k;
      indices.push(a, a + 1, a + side + 1, a + 1, a + side + 2, a + side + 1);
    }
  return { positions, indices };
}

/** Six times the enclosed volume. */
function volume(positions: readonly number[], faces: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < faces.length; i += 3) {
    const [a, b, c] = faces.slice(i, i + 3).map((v) => positions.slice(3 * v, 3 * v + 3)) as [number[], number[], number[]];
    sum += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) + a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return Math.abs(sum);
}

test("a ball keeps some of its own vertices, stays closed and stays within the error", () => {
  const { positions, indices } = ball(100, 40, 80);
  const error: number = 1;
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, error);
  assert.ok(vertices.length < positions.length / 3 / 4, String(vertices.length));
  assert.ok(vertices.every((vertex, i) => i === 0 || vertex > vertices[i - 1]!));
  const runs: Set<string> = new Set();
  for (let i: number = 0; i < faces.length; ++i) runs.add(faces[i]! + ">" + faces[i % 3 === 2 ? i - 2 : i + 1]!);
  assert.equal(runs.size, faces.length);
  for (const run of runs) assert.ok(runs.has(run.split(">").reverse().join(">")), run);
  // A chord sinks below the ball by at most a few of the errors that its ends carry.
  const whole: number = volume(positions, indices);
  const left: number = volume(positions, faces.map((v) => vertices[v]!));
  assert.ok(left < whole && left > whole * (1 - 3 * 4 * error / 100), String(left / whole));
});

test("no source vertex lies farther from the reduced surface than the error", () => {
  const { positions, indices } = ball(100, 40, 80);
  // Dents of one vertex, which the mean of the planes around them hides.
  for (let v: number = 7; v < positions.length / 3; v += 53) for (let k: number = 0; k < 3; ++k) positions[3 * v + k]! *= 1.02;
  const error: number = 1;
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, error);
  assert.ok(vertices.length < positions.length / 3 / 2, String(vertices.length));
  const weights: Float64Array = new Float64Array(3);
  const at = (v: number): [number, number, number] => [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
  for (let v: number = 0; v < positions.length / 3; ++v) {
    let least: number = Infinity;
    for (let i: number = 0; i < faces.length; i += 3)
      least = Math.min(least, closestPointOnTriangle(...at(v), ...at(vertices[faces[i]!]!), ...at(vertices[faces[i + 1]!]!), ...at(vertices[faces[i + 2]!]!), weights));
    assert.ok(Math.sqrt(least) <= error, v + " " + Math.sqrt(least));
  }
});

test("a finer error keeps more vertices", () => {
  const { positions, indices } = ball(100, 40, 80);
  const [fine, coarse] = [0.1, 1].map((error) =>
    AutoMovieGeometryMeshReduction.reduce(positions, indices, error).vertices.length) as [number, number];
  assert.ok(fine > 2 * coarse, fine + " " + coarse);
});

test("a flat sheet loses everything inside and keeps its whole open edge", () => {
  const side: number = 8;
  const { positions, indices } = sheet(side);
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, 1e-3);
  const edge = (v: number): boolean => [0, side].includes(positions[3 * v]!) || [0, side].includes(positions[3 * v + 2]!);
  for (let v: number = 0; v < positions.length / 3; ++v) if (edge(v)) assert.ok(vertices.includes(v), String(v));
  assert.ok(vertices.length < 4 * side + 4, String(vertices.length));
  let area: number = 0;
  for (let i: number = 0; i < faces.length; i += 3) {
    const [a, b, c] = faces.slice(i, i + 3).map((v) => 3 * vertices[v]!) as [number, number, number];
    area += (positions[b + 2]! - positions[a + 2]!) * (positions[c]! - positions[a]!) -
      (positions[b]! - positions[a]!) * (positions[c + 2]! - positions[a + 2]!);
  }
  assert.ok(Math.abs(area / 2 - side * side) < 1e-9, String(area / 2));
});

test("two balls joined by a rod thinner than the error stay closed with two faces on each edge", () => {
  const { positions, indices } = ball(100, 60, 60);
  // Squeeze the middle into a rod.
  for (let v: number = 0; v < positions.length; v += 3) {
    const near: number = Math.min(1, Math.abs(positions[v + 1]!) / 60) ** 6 + 0.002;
    positions[v]! *= near;
    positions[v + 2]! *= near;
  }
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, 1);
  assert.ok(vertices.length < positions.length / 3 / 4, String(vertices.length));
  const runs: Map<string, number> = new Map();
  for (let i: number = 0; i < faces.length; ++i) {
    const run: string = faces[i]! + ">" + faces[i % 3 === 2 ? i - 2 : i + 1]!;
    runs.set(run, (runs.get(run) ?? 0) + 1);
  }
  for (const [run, count] of runs) {
    assert.equal(count, 1, run);
    assert.ok(runs.has(run.split(">").reverse().join(">")), run);
  }
});

test("a closed part smaller than the error keeps four faces that enclose a volume", () => {
  const { positions, indices } = ball(0.1, 6, 8);
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, 1);
  assert.equal(vertices.length, 4);
  assert.equal(faces.length, 12);
  assert.ok(volume(positions, faces.map((v) => vertices[v]!)) > 0);
});
