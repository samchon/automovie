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
import type { ISkinSolver } from "./ISkinSolver";
import type { ISolvedSkin } from "./ISolvedSkin";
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
});
