import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly } from "../../geometry/solid/AutoMovieGeometryLoftAssembly";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { meshLoftGrid } from "./meshLoftGrid";
import { prepareLoftSolid } from "./prepareLoftSolid";

const { cos, hypot, sin } = AutoMovieGeometryMath;

const build = (sketch: ILoftSolidSketch, frame: ILoftFrame | null = null): ILoftMesh | null =>
  meshLoftGrid({ type: "part", name: "tube", solid: prepareLoftSolid(sketch), frame, root: 0 });

/** A tube of radius 5 round a line through the given places, with sketches square to x. */
const tube = (detail: number, line: readonly AutoMovieVector3Tuple[], caps: [number, number]): ILoftSolidSketch => ({
  detail,
  start: [caps[0], line[0]![1], line[0]![2]], end: [caps[1], line.at(-1)![1], line.at(-1)![2]],
  rows: line.map(([x, y, z]) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple =>
    [x, y + 5 * cos(Math.PI * j / 8), z + 5 * sin(Math.PI * j / 8)])),
});

const straight = (detail: number): ILoftSolidSketch =>
  tube(detail, [0, 10, 20, 30, 40].map((x) => [x, 0, 0]), [-5, 45]);

function volume({ positions: p, indices }: ILoftMesh): number {
  let sum: number = 0;
  for (let k = 0; k < indices.length; k += 3) {
    const [a, b, c]: [number, number, number] = [3 * indices[k]!, 3 * indices[k + 1]!, 3 * indices[k + 2]!];
    sum += p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!)
      + p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!)
      + p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
  }
  return sum / 6;
}

test("a tube keeps no more samples than its turn asks for and names its place on every vertex", (): void => {
  const mesh: ILoftMesh | null = build(straight(1));
  assert.ok(mesh);
  // Ten degrees round a circle of radius 5 are 0.87, less than the detail, so chords of one detail turn on: 32 at least.
  const round: Set<number> = new Set();
  for (let v = 0; v < mesh.owners.length; ++v)
    if (Math.abs(mesh.positions[3 * v]! - 20) < 1e-9) round.add(mesh.charts[2 * v + 1]!);
  assert.ok(round.size >= 31 && round.size <= 64, `${round.size} vertices round the middle sketch`);
  mesh.owners.forEach((owner, v) => {
    assert.equal(owner, 0);
    const [x, y, z] = [mesh.positions[3 * v]!, mesh.positions[3 * v + 1]!, mesh.positions[3 * v + 2]!];
    // The skin is round where a sketch says so, to what a cubic between its points misses on a circle: 5 / 384 of the
    // radius times the fourth power of their angle (Hall and Meyer 1976).
    if (Math.abs(x - 20) > 1e-9) return;
    // The sketch points begin at y and run towards z, so the share round the tube is the turn.
    const turn: number = 2 * Math.PI * mesh.charts[2 * v + 1]!;
    const step: number = Math.PI / 8;
    assert.ok(hypot(y - 5 * cos(turn), z - 5 * sin(turn)) < 5 * 5 / 384 * step * step * step * step, `${y}, ${z} at ${turn}`);
    assert.ok(mesh.normals[3 * v + 1]! * y + mesh.normals[3 * v + 2]! * z > 4.95);
  });
  assert.deepEqual(mesh.parts, ["tube"]);
  assert.deepEqual(mesh.turned, { count: 0, at: null });
});

test("a tube bounds the same positive volume where it stands turned or reflected", (): void => {
  const plain: ILoftMesh | null = build(straight(1.5));
  assert.ok(plain);
  const size: number = volume(plain);
  // Between a tube of the straight length and one that is a radius longer at both ends.
  assert.ok(size > 25 * 40 * 3 && size < 25 * 50 * Math.PI, `volume ${size}`);
  for (const axes of [
    [[0, 1, 0], [-1, 0, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]],
  ] as ILoftFrame["axes"][]) {
    const placed: ILoftMesh | null = build(straight(1.5), { axes, origin: [3, -4, 5] });
    assert.ok(placed);
    assert.ok(Math.abs(volume(placed) - size) <= 1e-9 * size);
    placed.normals.forEach((_, i) => {
      if (i % 3) return;
      const p: number[] = [0, 1, 2].map((a) => placed.normals[i + a]!);
      const n: number[] = [0, 1, 2].map((a) => plain.normals[i + a]!);
      assert.ok(Math.abs(p[0]! - (axes[0][0] * n[0]! + axes[1][0] * n[1]!)) < 1e-15);
    });
  }
});

/** A tube of radius 5 whose line turns half round an axis at this distance. */
const bent = (far: number): ILoftSolidSketch => ({
  detail: 1, start: [far, 0, -4], end: [-far, 0, -4],
  rows: Array.from({ length: 13 }, (_, i) => Array.from({ length: 24 }, (__, j): AutoMovieVector3Tuple => {
    const [turn, reach]: [number, number] = [Math.PI * i / 12, far + 5 * cos(Math.PI * j / 12)];
    return [reach * cos(turn), 5 * sin(Math.PI * j / 12), reach * sin(turn)];
  })),
});

test("a bent tube is its own mesh while its inner side has a radius, and is contoured once that side folds", (): void => {
  const open: ILoftMesh | null = build(bent(5.5));
  assert.ok(open);
  assert.equal(open.turned.count, 0);
  // Pappus: the circle's area times the way of its middle, without the two round ends.
  const half: number = Math.PI * 25 * Math.PI * 5.5;
  assert.ok(volume(open) > 0.97 * half && volume(open) < half + 2 * 25 * Math.PI * 4, `volume ${volume(open)} beside ${half}`);
  assert.equal(build(bent(4.5)), null);
  const folded: ILoftMesh = AutoMovieGeometryLoftAssembly.mesh({ type: "part", name: "tube", sketch: bent(4.5) });
  const edges: Set<string> = new Set();
  folded.indices.forEach((from, k) => edges.add(`${from}:${folded.indices[k % 3 === 2 ? k - 2 : k + 1]!}`));
  assert.equal(edges.size, folded.indices.length);
  for (const edge of edges) assert.ok(edges.has(edge.split(":").reverse().join(":")), edge);
});

test("the faces of a ball stay as near to it as ten degrees between neighbours keep them", (): void => {
  const mesh: ILoftMesh | null = build({
    detail: 1.5, start: [0, -10, 0], end: [0, 10, 0],
    rows: Array.from({ length: 23 }, (_, i) => Array.from({ length: 48 }, (__, j): AutoMovieVector3Tuple => {
      const [level, turn]: [number, number] = [Math.PI * (i + 1) / 24, Math.PI * j / 24];
      return [10 * sin(level) * cos(turn), -10 * cos(level), 10 * sin(level) * sin(turn)];
    })),
  });
  assert.ok(mesh);
  const { positions: p, indices } = mesh;
  // A chord of ten degrees lies 10 (1 - cos 5) inside its circle, and a face has two of them square to each other.
  const deep: number = 2 * 10 * (1 - cos(Math.PI / 36));
  for (let k = 0; k < indices.length; k += 3) {
    const [x, y, z]: number[] = [0, 1, 2].map((a) =>
      (p[3 * indices[k]! + a]! + p[3 * indices[k + 1]! + a]! + p[3 * indices[k + 2]! + a]!) / 3);
    const inside: number = 10 - hypot(x!, y!, z!);
    assert.ok(inside > 0 && inside < deep, `${inside} inside at ${x}, ${y}, ${z}`);
  }
});

test("leaves a loft that crosses itself, folds back or has no size to the contour", (): void => {
  // The line runs round a loop back through its own beginning.
  const loop: AutoMovieVector3Tuple[] = Array.from({ length: 13 }, (_, i) => [0, 20 * sin(Math.PI * i / 6), 20 * cos(Math.PI * i / 6)]);
  const crossing: ILoftSolidSketch = {
    detail: 1.5, start: [0, -4, 20], end: [0, 4, 20],
    rows: loop.map(([, y, z], i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const [turn, wide]: [number, number] = [Math.PI * i / 6, 5 * cos(Math.PI * j / 8)];
      return [5 * sin(Math.PI * j / 8), y + wide * sin(turn), z + wide * cos(turn)];
    })),
  };
  assert.equal(build(crossing), null);
  // The third sketch stands behind the second one, so the skin between them looks inwards.
  assert.equal(build(tube(1.5, [[0, 0, 0], [20, 0, 0], [10, 0, 0], [30, 0, 0]], [-5, 35])), null);
  assert.equal(build(straight(200)), null);
});

test("a smooth tube keeps its angular resolution when its chords are shorter than the detail", () => {
  const mesh = build(straight(4));
  assert.ok(mesh);
  const phases = new Set<number>();
  for (let k = 0; k < mesh.owners.length; ++k) phases.add(mesh.charts[2 * k + 1]!);
  const sorted = [...phases].sort((a, b) => a - b);
  assert.ok(sorted.length >= 18);
  for (let j = 0; j < sorted.length; ++j)
    assert.ok(360 * ((sorted[j + 1] ?? sorted[0]! + 1) - sorted[j]!) <= 20);
});
