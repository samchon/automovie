import type {
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
import { prepareSkinJacobians } from "../skinning/prepareSkinJacobians";
import { prepareSkinMesh } from "../skinning/prepareSkinMesh";
import type { ISkinSolver } from "./ISkinSolver";
import type { ISolvedSkin } from "./ISolvedSkin";
import { SKIN_TURN_STEPS } from "./SKIN_TURN_STEPS";
import { prepareSkinSolver } from "./prepareSkinSolver";

const { multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;

const NONE: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const link = (
  bone: string, worldPosition: IAutoMovieVector3, worldRotation: IAutoMovieQuaternion = NONE,
): IAutoMovieResolvedBone => ({ bone, parent: null, localRotation: worldRotation, worldPosition, worldRotation });

/** A boom with a jib on it, and a wheel that carries none of the skin. */
const REST: readonly IAutoMovieResolvedBone[] = [
  link("boom", { x: 0.1, y: 1.3, z: 0.2 }),
  link("jib", { x: 0.6, y: 1.3, z: 0.2 }),
  link("wheel", { x: -2, y: 0, z: 0 }),
];

/** A strip of 0.6 m whose blend goes over from the boom to the jib. */
function strip(): IAutoMovieMesh {
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i <= 6; ++i)
    for (const z of [0.1, 0.3]) {
      positions.push(0.3 + 0.1 * i, 1.3, z);
      boneIndices.push(0, 1, 0, 0);
      weights.push(1 - i / 6, i / 6, 0, 0);
    }
  for (let i: number = 0; i < 6; ++i) {
    const a: number = 2 * i;
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  return {
    positions, normals: null, uvs: null, indices,
    skin: { joints: ["boom", "jib"], boneIndices, weights, strain: { maximum: 1.1, radii: [0.2, 0.2] } },
  };
}

/** The listed links turned and shifted together, the others as at rest. */
function carry(names: readonly string[], turn: IAutoMovieQuaternion, shift: IAutoMovieVector3): IAutoMovieResolvedBone[] {
  return REST.map((one) => names.includes(one.bone)
    ? link(
        one.bone,
        AutoMovieGeometryVector3.add(rotateVector(turn, one.worldPosition), shift),
        multiply(turn, one.worldRotation),
      )
    : one);
}

const TURN: IAutoMovieQuaternion = normalize({ x: 0.3, y: -0.5, z: 0.2, w: 0.7 });
const SHIFT: IAutoMovieVector3 = { x: 0.7, y: -0.4, z: 1.9 };

describe("prepareSkinSolver", () => {
  const solveOf = (solver: ISkinSolver, bones: readonly IAutoMovieResolvedBone[], weights: number[] = []): ISolvedSkin =>
    solver.solve({ bones, driven: weights, resolved: weights });

  test("a strain adds nothing where its links stand to each other as at rest, and is not asked", () => {
    const mesh: IAutoMovieMesh = strip();
    const solver: ISkinSolver = prepareSkinSolver({ mesh, rest: REST, reach: new Int32Array(0) });
    const still: ISolvedSkin = solveOf(solver, REST);
    assert.equal(still.vertices.length, 0);
    for (const bones of [
      carry(["wheel"], TURN, SHIFT),
      carry(["boom", "jib"], TURN, SHIFT),
      carry(["boom", "jib"], { x: -TURN.x, y: -TURN.y, z: -TURN.z, w: -TURN.w }, SHIFT),
    ]) {
      assert.equal(solveOf(solver, bones), still);
      // The fit itself moves nothing there either.
      assert.equal(prepareMeshContact(mesh, REST).instantiate()(bones, []).vertices.length, 0);
    }
  });

  test("a resting body some kilometres away is not asked, and a shift of a micrometre in it is", () => {
    const solver: ISkinSolver = prepareSkinSolver({ mesh: strip(), rest: REST, reach: new Int32Array(0) });
    const still: ISolvedSkin = solveOf(solver, REST);
    for (const far of [3e3, -7e4]) {
      const away: IAutoMovieVector3 = { x: far, y: 0.3 * far, z: -0.7 * far };
      const bones: IAutoMovieResolvedBone[] = carry(["boom", "jib"], TURN, away);
      assert.equal(solveOf(solver, bones), still);
      const jib: IAutoMovieResolvedBone = bones[1]!;
      bones[1] = link("jib", { ...jib.worldPosition, x: jib.worldPosition.x + 1e-6 }, jib.worldRotation);
      assert.notEqual(solveOf(solver, bones), still);
    }
  });

  test("a bend between the links, a small one too, and a shape on them ask the strain", () => {
    const mesh: IAutoMovieMesh = {
      ...strip(),
      targets: [{ name: "bulge", indices: [6], positions: [0, 0.05, 0], normals: null }],
    };
    const solver: ISkinSolver = prepareSkinSolver({ mesh, rest: REST, reach: new Int32Array(0) });
    const still: ISolvedSkin = solveOf(solver, REST, [0]);
    const bent: ISolvedSkin = solveOf(solver, carry(["jib"], TURN, { x: 0, y: 0, z: 0 }), [0]);
    assert.ok(bent.vertices.length > 0);
    assert.notEqual(solveOf(solver, carry(["jib"], NONE, { x: 1e-6, y: 0, z: 0 }), [0]), still);
    assert.notEqual(solveOf(solver, REST, [1]), still);
  });

  test("a nearly collapsed blend tells how far a fold and a unit normal stay short, and an ordinary one tells nothing", () => {
    const { skin, positions, ...base }: IAutoMovieMesh = strip();
    const { joints, boneIndices, weights } = skin!;
    // The middle row stands on the pivot of the jib with half of each link. The row before it lies higher.
    const plain: IAutoMovieMesh = {
      ...base, skin: { joints, boneIndices, weights },
      positions: Array.from(positions, (one, at) => at === 13 || at === 16 ? one + 0.1 : one),
    };
    const mesh: IAutoMovieMesh = {
      ...plain,
      skin: {
        ...plain.skin!,
        correctives: {
          moved: [6, 7],
          folds: [{
            center: { x: 0.6, y: 1.3, z: 0.2 }, radius: { x: 0.4, y: 0.4, z: 0.4 }, plateau: 0.5, share: 0.5, passes: 1,
            from: 0.1, to: 1,
            swings: [{ bone: "jib", parent: "boom", axis: { x: 1, y: 0, z: 0 }, toward: { x: 0, y: 1, z: 0 } }],
          }],
        },
      },
    };
    const all: Int32Array = Int32Array.from({ length: 14 }, (_, v): number => v);
    const solver: ISkinSolver = prepareSkinSolver({ mesh, rest: REST, reach: all });
    const bend = (degrees: number): IAutoMovieResolvedBone[] => {
      const half: number = (degrees * Math.PI) / 360;
      return REST.map((one) => one.bone === "jib"
        ? link("jib", one.worldPosition, { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) })
        : one);
    };
    const bones: IAutoMovieResolvedBone[] = bend(179.9);
    const before: ArrayLike<number> = prepareSkinMesh(plain, REST)(bones);
    const after: ArrayLike<number> = prepareSkinMesh(mesh, REST)(bones);
    // One pass asks each middle point for half of the way to the mean of its four neighbours.
    const middle: readonly (readonly [vertex: number, ring: readonly number[]])[] = [[6, [4, 5, 7, 8]], [7, [5, 6, 8, 9]]];
    const short: number = Math.max(...middle.map(([v, ring]) =>
      Math.hypot(...[0, 1, 2].map((k) => {
        const mean: number = ring.reduce((sum, one): number => sum + before[3 * one + k]! / 4, 0);
        return (before[3 * v + k]! + mean) / 2 - after[3 * v + k]!;
      }))));
    const solved: ISolvedSkin = solveOf(solver, bones);
    assert.ok(short > 1e-3);
    assert.ok(Math.abs(solved.missed!.short! - short) < 1e-9, `${solved.missed!.short} instead of ${short}`);

    const [old, now]: number[][] = [before, after].map((places) => unitNormals(places, mesh.indices!));
    const maps: Float64Array = prepareSkinJacobians(mesh, REST)(bones, all, new Float64Array(9 * 14));
    const lit: ISolvedSkin = solver.light({ bones }, solved);
    const turns: number[] = Array.from(lit.shading, (one) => one / SKIN_TURN_STEPS);
    // What the blend makes of the stored additions, against the change of the drawn normals.
    const dulled: number = Math.max(...Array.from(all, (v) => Math.hypot(...[0, 1, 2].map((row) =>
      now![3 * v + row]! - old![3 * v + row]! -
      [0, 1, 2].reduce((sum, k): number => sum + maps[9 * v + 3 * row + k]! * turns[3 * v + k]!, 0)))));
    assert.ok(dulled > 0.01);
    assert.ok(Math.abs(lit.missed!.dulled! - dulled) < 1e-6, `${lit.missed!.dulled} instead of ${dulled}`);
    assert.equal(lit.missed!.short, solved.missed!.short);

    const clear: IAutoMovieResolvedBone[] = bend(90);
    assert.equal(solver.light({ bones: clear }, solveOf(solver, clear)).missed, undefined);
  });
});

/** The unit sum of the face cross products round each vertex. */
function unitNormals(places: ArrayLike<number>, indices: ArrayLike<number>): number[] {
  const sums: number[] = Array.from(places, (): number => 0);
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    const [u, v] = [b, c].map((to) => [0, 1, 2].map((k) => places[3 * to + k]! - places[3 * a + k]!)) as [number[], number[]];
    for (const corner of [a, b, c])
      for (let k: number = 0; k < 3; ++k)
        sums[3 * corner + k]! += u[(k + 1) % 3]! * v[(k + 2) % 3]! - u[(k + 2) % 3]! * v[(k + 1) % 3]!;
  }
  return sums.map((one, at) => {
    const from: number = at - at % 3;
    return one / Math.hypot(sums[from]!, sums[from + 1]!, sums[from + 2]!);
  });
}
