import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { trimHumanSkin } from "../skin-rig/trimHumanSkin";
import { HUMAN_LID_RING } from "./HUMAN_LID_RING";
import { traceHumanLidRing } from "./traceHumanLidRing";

const { stations, front }: typeof HUMAN_LID_RING = HUMAN_LID_RING;

/** Rows of a ring across the margin, over its width: the back edge, its middle, the front edge and the inner wall. */
const ACROSS: readonly number[] = [0, 0.5, 1, 0.9 / front];

/** The ring of the left eye without some of its sections, and a vertex of the face. */
function ring(missing: number): Parameters<typeof traceHumanLidRing>[0] {
  const coordinates: number[] = [0, 0, 0];
  const positions: number[] = [0.1, 0, -0.03];
  for (let s: number = 0; s < stations - missing; ++s) for (const across of ACROSS) {
    const angle: number = 2 * Math.PI * (s + 0.5) / stations;
    coordinates.push(1, s / (stations - missing - 1), 2 * Math.PI * front * across);
    positions.push(0.1 + 0.001 * across, -0.005 * AutoMovieGeometryMath.sin(angle), -0.03 - 0.014 * AutoMovieGeometryMath.cos(angle));
  }
  return { coordinates, positions, owners: ["head.mass", "eyelid.left"], stationSpans: Float64Array.of(0, 0, 0, stations - missing - 1) };
}

test("trimmed rings keep the original sections, half-section ties and the first of equally close vertices", (): void => {
  // A cut removes both corners of one ring. In another, a sample half way to
  // the upper lid takes the place of its first section. Its share of the last
  // section rounds down there, so the way back misses the half.
  const half: number = stations / 2;
  const tie: number = Array.from({ length: half - 8 }, (_, i) => half + 8 + i).find((n) => (half - 0.5) / n * n < half - 0.5)!;
  for (const [first, last] of [[3, stations - 4], [0, tie]] as const) {
    const sections: number[] = Array.from({ length: stations }, (_, i) => i);
    if (last === tie) sections[half] = half - 0.5;
    sections.push(10);
    const kept: number[] = sections.flatMap((s, i) => s >= first && s <= last ? [i] : []);
    const mesh = trimHumanSkin({
      owners: ["head.mass", "eyelid.right"],
      coordinates: sections.flatMap((s) => [1, s, 0]),
      positions: sections.flatMap((_, i) => [0, 0, 0.01 + i * 0.001]),
      indices: kept.slice(2).flatMap((v, i) => [kept[0]!, kept[i + 1]!, v]),
    });
    const paths = traceHumanLidRing({ ...mesh, coordinates: mesh.normalizedCoordinates }).get(1);
    assert.deepEqual(paths?.[0], Array.from({ length: half - first }, (_, i) => i));
    assert.deepEqual(paths?.[1], Array.from({ length: last - half + 1 }, (_, i) => half - first + i));
  }
});

test("a drawn ring gives the back edges of both lids from corner to corner", (): void => {
  const mesh: ReturnType<typeof ring> = ring(0);
  const edges: ReturnType<typeof traceHumanLidRing> = traceHumanLidRing(mesh);
  assert.deepEqual([...edges.keys()], [-1]);
  const [lower, upper]: [number[], number[]] = edges.get(-1)!;
  for (const [path, sign] of [[lower, -1], [upper, 1]] as const) {
    assert.equal(path.length, stations / 2);
    path.forEach((v: number, i: number): void => {
      assert.equal(mesh.coordinates[3 * v + 2], 0);
      assert.equal(Math.sign(mesh.positions[3 * v + 1]!), sign);
      assert.ok(i === 0 || mesh.positions[3 * v + 2]! > mesh.positions[3 * path[i - 1]! + 2]!);
    });
  }
});

test("a ring without its upper lid and other skin give no edges", (): void => {
  assert.equal(traceHumanLidRing(ring(stations / 2)).size, 0);
  assert.equal(traceHumanLidRing({ ...ring(0), owners: ["head.mass", "head.brow"] }).size, 0);
});
