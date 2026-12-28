import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import { countArrayElements } from "../test/countArrayElements";
import { prepareVertexTurns } from "./prepareVertexTurns";

const SIDES: number = 64;

/** A closed cone of unit height, wound outward: the tip, the middle of its base and its rim. */
function cone(radius: number): { positions: number[]; triangles: number[] } {
  const positions: number[] = [0, 0, 1, 0, 0, 0];
  const triangles: number[] = [];
  for (let k: number = 0; k < SIDES; ++k) {
    const angle: number = (2 * Math.PI * k) / SIDES;
    positions.push(radius * AutoMovieGeometryMath.cos(angle), radius * AutoMovieGeometryMath.sin(angle), 0);
    const [here, next]: [number, number] = [2 + k, 2 + ((k + 1) % SIDES)];
    triangles.push(0, here, next, 1, next, here);
  }
  return { positions, triangles };
}

test("tells the turns outside each vertex, also at the tip of a needle", () => {
  for (const radius of [0.5, 0.02]) {
    const { positions, triangles } = cone(radius);
    const count: number = positions.length / 3;
    const all: number[] = Array.from({ length: count }, (_, v) => v);
    assert.deepEqual(all.map(prepareVertexTurns(triangles)(positions)), all.map(() => 0));
    // Turned inside out, its material counts the other way round.
    assert.deepEqual(all.map(prepareVertexTurns([...triangles].reverse())(positions)), all.map(() => -1));
    // A small copy inside the body goes round nothing of its own, but the body goes round it.
    const inner: number[] = positions.map((p, at) => (at % 3 === 2 ? 0.1 + 0.2 * p : 0.2 * p));
    const both = prepareVertexTurns([...triangles, ...triangles.map((v) => v + count)])([...positions, ...inner]);
    assert.deepEqual(all.map((v) => both(count + v)), all.map(() => 1));
  }
});

test("moves the tree of the first pose to each later one", () => {
  const { positions, triangles } = cone(0.5);
  const count: number = positions.length / 3;
  const turns = prepareVertexTurns(triangles);
  const told: number[] = [];
  const pose = (bend: number): number[] =>
    positions.map((p, at) => (at % 3 === 0 ? p + bend * positions[at + 2]! * positions[at + 2]! : p));
  const made: number[] = [0, 0.3, 1.5].map((bend) => {
    const posed: number[] = pose(bend);
    return countArrayElements(() => {
      const at = turns(posed);
      for (let v: number = 0; v < count; ++v) told.push(at(v));
    });
  });
  assert.ok(made[0]! > triangles.length, `${made[0]} elements for the first pose`);
  assert.deepEqual(made.slice(1), [0, 0]);
  const anew: number[] = [0, 0.3, 1.5].flatMap((bend) => {
    const posed: number[] = pose(bend);
    const wind = createMeshWindingQuery({ positions: posed, normals: null, uvs: null, indices: triangles, skin: null });
    return Array.from({ length: count }, (_, v) => Math.floor(wind(posed.slice(3 * v, 3 * v + 3)).winding));
  });
  assert.deepEqual(told, anew);
});

test("copies first pose once and refits only when coordinates change in place", () => {
  const { positions, triangles } = cone(0.5);
  const count: number = positions.length / 3;
  const turns = prepareVertexTurns(triangles);
  let coord0Reads: number = 0;
  const live: number[] = positions.slice();
  const watched: ArrayLike<number> = new Proxy(live, {
    get(target: number[], prop: string | symbol): unknown {
      if (prop === "0") ++coord0Reads;
      return Reflect.get(target, prop, target);
    },
  });
  // First pose copies vertex 0 once for tree build (plus one query read at v=0 = 2 total,
  // down from 3 when place() copied the first pose twice).
  assert.equal(turns(watched)(0), 0);
  assert.equal(coord0Reads, 2);

  // Repeating the identical array reads coordinates to compare and skips refit.
  const identicalAllocs: number = countArrayElements(() => {
    assert.equal(turns(live)(0), 0);
  });
  assert.equal(identicalAllocs, 0);

  // Positive control: mutating the same array in place (inverting the cone inside out)
  // triggers a refit and changes the vertex turn from 0 to -1.
  for (let v: number = 0; v < count; ++v) live[3 * v + 2] = 1 - live[3 * v + 2]!;
  assert.equal(turns(live)(0), -1);
});
