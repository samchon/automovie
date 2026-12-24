import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSurfaceCage, IAutoMovieSurfaceNetwork } from "@automovie/interface";

import { sweepBottle } from "../test/engine/sweepBottle";
import { sweepBranchedBody } from "../test/engine/sweepBranchedBody";
import { sweepHoledNetwork } from "../test/engine/sweepHoledNetwork";
import { sweepManifold } from "../test/engine/sweepManifold";
import { sweepTransitionTube } from "../test/engine/sweepTransitionTube";
import { rigSurfaceNetwork } from "./rigSurfaceNetwork";

const TIERS: string[] = ["lowest", "low", "medium", "high"];

function cageOf(network: IAutoMovieSurfaceNetwork, tier: string): IAutoMovieSurfaceCage {
  return rigSurfaceNetwork({ network, tier }).cage;
}

// A quad's vertex cycle from its least vertex, so equal quads compare equal.
function canonical(q: readonly number[]): string {
  const k: number = q.indexOf(Math.min(...q));
  return [0, 1, 2, 3].map((i: number): number => q[(k + i) % 4]!).join(",");
}

// The vertex that mirrors each vertex across x = 0, or null when one is missing.
function mirror(points: ArrayLike<number>): number[] | null {
  const grid = (x: number, y: number, z: number): string =>
    `${Math.round(x * 1e7)},${Math.round(y * 1e7)},${Math.round(z * 1e7)}`;
  const at: Map<string, number> = new Map();
  for (let i: number = 0; i < points.length / 3; ++i) at.set(grid(points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!), i);
  const map: number[] = [];
  for (let i: number = 0; i < points.length / 3; ++i) {
    const j: number | undefined = at.get(grid(-points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!));
    if (j === undefined) return null;
    map.push(j);
  }
  return map;
}

function mirrored(points: ArrayLike<number>, map: readonly number[]): boolean {
  return map.every(
    (j: number, i: number): boolean =>
      Math.abs(points[3 * j]! + points[3 * i]!) <= 1e-9 &&
      Math.abs(points[3 * j + 1]! - points[3 * i + 1]!) <= 1e-9 &&
      Math.abs(points[3 * j + 2]! - points[3 * i + 2]!) <= 1e-9,
  );
}

describe("rigSurfaceNetwork", (): void => {
  test("samples closed manifold cages open only at declared rings", (): void => {
    const bodies: [string, IAutoMovieSurfaceNetwork][] = [
      ["bottle", sweepBottle()],
      ["holed", sweepHoledNetwork()],
      ["branched", sweepBranchedBody()],
    ];
    for (const [name, network] of bodies)
      for (const tier of TIERS)
        assert.deepEqual(sweepManifold(cageOf(network, tier)), { wound: true, twoFaced: true, boundaryIsRings: true, fans: true }, `${name} ${tier}`);
  });

  test("an undeclared opening fails the ring check", (): void => {
    assert.equal(sweepManifold(cageOf({ ...sweepBottle(), rings: [] }, "low")).boundaryIsRings, false);
  });

  test("reshaping keeps the cage topology while moving its targets", (): void => {
    const topology = (cage: IAutoMovieSurfaceCage): string => JSON.stringify([cage.cage.faces, cage.cage.uvFaces, cage.corners, cage.rings]);
    for (const tier of ["lowest", "high"]) {
      const a: IAutoMovieSurfaceCage = cageOf(sweepBranchedBody(), tier);
      const b: IAutoMovieSurfaceCage = cageOf(sweepBranchedBody({ breadth: 1.15, branch: 0.9 }), tier);
      assert.equal(topology(a), topology(b), tier);
      assert.ok(a.targets.some((x: number, k: number): boolean => Math.abs(x - b.targets[k]!) > 1e-3), tier);
    }
  });

  test("a mirror-symmetric network samples a mirror-symmetric cage of reversed faces", (): void => {
    for (const tier of TIERS) {
      const cage: IAutoMovieSurfaceCage = cageOf(sweepBranchedBody(), tier);
      const map: number[] | null = mirror(cage.targets);
      assert.ok(map !== null, `${tier}: a target has no mirror`);
      assert.ok(mirrored(cage.targets, map), `${tier} targets`);
      assert.ok(mirrored(cage.cage.positions, map), `${tier} controls`);
      const faces: Set<string> = new Set(cage.cage.faces.map(canonical));
      assert.ok(map.every((j: number, i: number): boolean => map[j] === i), `${tier} involution`);
      assert.ok(
        cage.cage.faces.every((q: number[]): boolean => faces.has(canonical([q[3]!, q[2]!, q[1]!, q[0]!].map((v: number): number => map[v]!)))),
        `${tier} faces`,
      );
    }
  });

  test("divides every count alike until the faces keep a stated distance", (): void => {
    const network: IAutoMovieSurfaceNetwork = sweepTransitionTube({ bow: 0 });
    const counts: number[] = [2e-2, 1e-3, 1e-4].map((deviation: number): number => {
      const cage: IAutoMovieSurfaceCage = rigSurfaceNetwork({ network, tier: "low", deviation, fit: false }).cage;
      // The middle of a chord round the tube lies farthest inside its 50 mm radius.
      for (const face of cage.cage.faces)
        for (const [k, a] of face.entries()) {
          const b: number = face[(k + 1) % 4]!;
          const at = (axis: number): number => (cage.targets[3 * a + axis]! + cage.targets[3 * b + axis]!) / 2;
          assert.ok(Math.abs(0.05 - Math.hypot(at(0), at(2))) <= deviation, `${deviation}`);
        }
      const manifold = sweepManifold(cage);
      assert.ok(manifold.wound && manifold.twoFaced && manifold.fans);
      return cage.divisions!;
    });
    assert.equal(counts[0], 1);
    assert.ok(counts[1]! > 1 && counts[2]! > counts[1]!, counts.join());
    assert.throws((): unknown => rigSurfaceNetwork({ network, tier: "low", deviation: 0 }), /positive deviation/);
    assert.throws((): unknown => rigSurfaceNetwork({ network, tier: "closest" }), /tier closest/);
  });
});
