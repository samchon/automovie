import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { nearestLoftTriangle } from "../loft-solid/nearestLoftTriangle";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { reachLoftFace } from "./reachLoftFace";

const { cos, sin } = AutoMovieGeometryMath;

type Face = readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];

const [RADIUS, REACH]: [number, number] = [5, 1];

/** A ball round the origin that counts how often its hierarchy is read. */
function counted(): { part: ILoftComposition.IPart; reads: () => number } {
  let reads: number = 0;
  const solid = prepareLoftSolid({
    detail: 0.5, start: [0, -RADIUS, 0], end: [0, RADIUS, 0],
    rows: [1, 2, 3, 4, 5].map((i) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = RADIUS * sin(Math.PI * i / 6);
      return [wide * cos(Math.PI * j / 6), -RADIUS * cos(Math.PI * i / 6), wide * sin(Math.PI * j / 6)];
    })),
  });
  const nodes: Int32Array = new Proxy(solid.nodes, {
    get: (target, key) => {
      ++reads;
      return Reflect.get(target, key, target) as unknown;
    },
  });
  return { part: { type: "part", name: "ball", solid: { ...solid, nodes }, frame: null, root: 0 }, reads: () => reads };
}

const apart = (p: AutoMovieVector3Tuple, q: AutoMovieVector3Tuple): number =>
  Math.sqrt(p.reduce((sum, v, a) => sum + (v - q[a]!) * (v - q[a]!), 0));

/** The search that halves the face until every piece is cleared from its middle, down to a radius. */
function halve(part: ILoftComposition.IPart, face: Face, fine: number): boolean {
  const hit = new Float64Array(3);
  const pieces: Face[] = [face];
  while (pieces.length) {
    const [a, b, c] = pieces.pop()!;
    const at = a.map((v, i) => (v + b[i]! + c[i]!) / 3) as [number, number, number];
    const radius: number = Math.max(apart(at, a), apart(at, b), apart(at, c));
    if (nearestLoftTriangle(part, ...at, REACH - part.solid.rise + radius, hit) < 0) continue;
    if (Math.sqrt(hit[0]!) < REACH) return true;
    if (radius <= fine) continue;
    const [ab, bc, ca] = [apart(a, b), apart(b, c), apart(c, a)];
    const [p, q, r] = ab >= bc && ab >= ca ? [a, b, c] : bc >= ca ? [b, c, a] : [c, a, b];
    const half = p.map((v, i) => (v + q[i]!) / 2) as [number, number, number];
    pieces.push([p, half, r], [half, q, r]);
  }
  return false;
}

/** Least distance to the ball among even places of a face, and how far the face goes beyond them at most. */
function sample(part: ILoftComposition.IPart, [a, b, c]: Face): { least: number; step: number } {
  const [hit, steps] = [new Float64Array(3), 60];
  let least: number = Infinity;
  for (let i: number = 0; i <= steps; ++i) for (let j: number = 0; i + j <= steps; ++j) {
    const at = a.map((v, k) => v + (i * (b[k]! - v) + j * (c[k]! - v)) / steps) as [number, number, number];
    nearestLoftTriangle(part, ...at, Infinity, hit);
    least = Math.min(least, Math.sqrt(hit[0]!));
  }
  return { least, step: Math.max(apart(a, b), apart(b, c), apart(c, a)) / steps };
}

/** A wide face at a height over the ball, moved along. */
const above = (height: number, along: number = 0): Face =>
  [[-9 + along, height, -7], [9 + along, height, -7], [along, height, 11]];

test("a face is told its closest place, wherever on it that lies", () => {
  const faces: readonly (readonly [string, Face])[] = [
    ["whose middle comes near", above(RADIUS + 0.8)],
    ["whose side comes near", above(RADIUS + 0.6, 7)],
    ["whose corner comes near", [[0, RADIUS + 0.7, 0], [4, 12, 1], [-3, 13, 2]]],
    ["whose edge passes the ball", [[-9, RADIUS + 0.8, 0], [9, RADIUS + 0.8, 0], [0, 20, 0]]],
    ["that touches a tip", [[-3, RADIUS, -3], [3, RADIUS, -3], [0, RADIUS, 4]]],
  ];
  for (const [name, face] of faces) {
    const { part } = counted();
    const found = reachLoftFace(part, face, REACH);
    assert.ok(found && found.distance < REACH, name);
    const { least, step } = sample(part, face);
    assert.ok(found.distance <= least + 1e-12 && found.distance >= least - step, `${name}: ${found.distance} beside ${least}`);
    // The place lies as far from the skin as it is told, at the triangle that is told.
    const hit = new Float64Array(3);
    nearestLoftTriangle(part, ...found.at, Infinity, hit);
    assert.ok(Math.abs(Math.sqrt(hit[0]!) - found.distance) < 1e-9, name);
  }
});

test("a face that goes through the skin far from all its edges lies at no distance", () => {
  const { part } = counted();
  for (const face of [
    [[-40, 1, -40], [40, 1, -40], [0, 1, 60]],
    [[-40, 0.7, -41], [43, 2.1, -40], [1, -3.3, 60]],
  ] as const) assert.ok(reachLoftFace(part, face, REACH)!.distance < 1e-9);
});

test("a face just outside the reach is cleared in one descent, without halving it", () => {
  const [now, before] = [counted(), counted()];
  // The corners of the ball's triangles lie on it, and the closest place of the face lies over its tip.
  const face: Face = above(RADIUS + REACH + 1e-3);
  assert.equal(reachLoftFace(now.part, face, REACH), null);
  assert.equal(halve(before.part, face, 0.1), false);
  const depth: number = Math.log2(now.part.solid.nodes.length / 2);
  assert.ok(now.reads() <= 8 * depth, `${now.reads()} reads in a hierarchy of ${depth} levels`);
  assert.ok(before.reads() > 100 * now.reads(), `${before.reads()} against ${now.reads()}`);
});

test("a face within the reach by less than the halving can tell is found", () => {
  const { part } = counted();
  const faces: readonly Face[] = [0.3, 0.9, 1.7, 2.6, 3.1, 4.2].map((along) => above(RADIUS + REACH - 1e-5, along));
  assert.ok(faces.some((face) => !halve(part, face, 0.1)));
  for (const face of faces) assert.ok(reachLoftFace(part, face, REACH));
});

test("a face far from the skin and a part that fills its place read nothing below the root", () => {
  const { part, reads } = counted();
  assert.equal(reachLoftFace(part, above(60), REACH), null);
  assert.equal(reachLoftFace({ ...part, root: null }, above(0), REACH), null);
  assert.equal(reads(), 0);
});
