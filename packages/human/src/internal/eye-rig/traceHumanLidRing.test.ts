import assert from "node:assert/strict";
import { test } from "vitest";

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
    coordinates.push(1, s, 2 * Math.PI * front * across);
    positions.push(0.1 + 0.001 * across, -0.005 * Math.sin(angle), -0.03 - 0.014 * Math.cos(angle));
  }
  return { coordinates, positions, owners: ["head.mass", "eyelid.left"] };
}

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
