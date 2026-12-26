import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { multiply } from "../rotation/quaternion";
import { prepareSkinFoldTopology } from "./prepareSkinFoldTopology";
import { prepareSkinMesh } from "./prepareSkinMesh";
import { prepareSkinOffsets } from "./prepareSkinOffsets";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** The hinge's two bones, the upper one turned by `angle` about an axis. */
function bones(axis: "x" | "y" | "z", angle: number): IAutoMovieResolvedBone[] {
  const base: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.sin(0.2), w: Math.cos(0.2) };
  const turned: IAutoMovieQuaternion = multiply(base, {
    ...STILL,
    [axis]: Math.sin(angle / 2),
    w: Math.cos(angle / 2),
  });
  return (["chassis", "mast"] as const).map(
    (bone: "chassis" | "mast"): IAutoMovieResolvedBone => {
      const worldRotation: IAutoMovieQuaternion = bone === "chassis" ? base : turned;
      return {
        bone,
        localRotation: worldRotation,
        worldPosition: { x: 0, y: 0, z: 0 },
        worldRotation,
      };
    },
  );
}

const FOLD: IAutoMovieMeshSkinCorrectives.IFold = {
  center: { x: 0, y: 0.3, z: 0 },
  radius: { x: 0.8, y: 0.8, z: 0.8 },
  plateau: 0.38,
  share: 0.4,
  passes: 3,
  // A turn about +Z takes +Y towards -X.
  swings: [bend({ x: -1, y: 0, z: 0 })],
  from: 0.5,
  to: 1.5,
};

/** The upper bone's bend to one side. */
function bend(toward: IAutoMovieMeshSkinCorrectives.ISwing["toward"]): IAutoMovieMeshSkinCorrectives.ISwing {
  return { bone: "mast", parent: "chassis", axis: { x: 0, y: 1, z: 0 }, toward };
}

/**
 * A raised centre inside a ring of six at radius one. A second centre at the
 * first one's place stands for a texture seam.
 */
function fan(
  folds: IAutoMovieMeshSkinCorrectives.IFold[] = [FOLD],
  moved: number[] = [0, 1, 2, 3, 4, 5, 6, 7],
): IAutoMovieMesh {
  const positions: number[] = [0, 0.3, 0, 0, 0.3, 0];
  const indices: number[] = [];
  const weights: number[] = [0.5, 0.5, 0.5, 0.5];
  for (let k: number = 0; k < 6; ++k) {
    const angle: number = (k * Math.PI) / 3;
    positions.push(Math.cos(angle), 0.1 * k, Math.sin(angle));
    weights.push(k / 5, 1 - k / 5);
    indices.push(k < 3 ? 0 : 1, 2 + ((k + 1) % 6), 2 + k);
  }
  return {
    positions,
    normals: null,
    uvs: null,
    indices,
    skin: {
      joints: ["chassis", "mast"],
      influences: 2,
      boneIndices: positions.flatMap((_, i): number[] => (i % 3 === 0 ? [0, 1] : [])),
      weights,
      correctives: { moved, folds },
    },
  } as unknown as IAutoMovieMesh;
}

const REST: IAutoMovieResolvedBone[] = bones("z", 0);

/** The posed skin without its folds. */
function bare(posed: IAutoMovieResolvedBone[]): number[] {
  const mesh: IAutoMovieMesh = fan();
  delete mesh.skin!.correctives;
  return prepareSkinMesh(mesh, REST)(posed);
}

/** Check that the posed centres went `share` of the way to the ring's mean. */
function check(
  mesh: IAutoMovieMesh,
  posed: IAutoMovieResolvedBone[],
  share: number,
): void {
  const before: number[] = bare(posed);
  const after: number[] = prepareSkinMesh(mesh, REST)(posed);
  for (let k: number = 0; k < 3; ++k) {
    let mean: number = 0;
    for (let v: number = 2; v < 8; ++v) {
      mean += before[3 * v + k]! / 6;
      assert.ok(Math.abs(after[3 * v + k]! - before[3 * v + k]!) < 1e-12);
    }
    for (const centre of [0, 1])
      assert.ok(
        Math.abs(
          after[3 * centre + k]! -
            ((1 - share) * before[3 * centre + k]! + share * mean),
        ) < 1e-12,
        `centre ${centre}, axis ${k}`,
      );
  }
}

describe("prepareSkinOffsets", (): void => {
  test("each pass takes the posed fold its share towards its neighbours' mean", (): void => {
    const forward: IAutoMovieMeshSkinCorrectives.IFold = {
      ...FOLD, swings: [bend({ x: 0, y: 0, z: 1 })],
    };
    check(fan(), bones("z", 1.7), 1 - 0.6 ** 3);
    check(fan([forward]), bones("x", 1.7), 1 - 0.6 ** 3);
    check(fan([{ ...FOLD, passes: 1 }]), bones("z", 1.7), 0.4);
  });

  test("the share is whole up to the plateau and falls smoothly behind it", (): void => {
    // The centres lie halfway from the fold's middle to its end.
    const beside = (plateau: number): IAutoMovieMesh =>
      fan([{ ...FOLD, center: { x: 0.4, y: 0.3, z: 0 }, plateau, passes: 1 }], [0, 1]);
    check(beside(0.5), bones("z", 1.7), 0.4);
    check(beside(0), bones("z", 1.7), 0.4 / 2);
  });

  test("the fairing sets in with the bend to its side and ignores a twist", (): void => {
    const place = prepareSkinOffsets(fan(), REST);
    for (const posed of [REST, bones("z", 0.49), bones("y", 2), bones("z", -1.7), bones("x", 1.7)])
      for (const x of place(posed)) assert.equal(Math.abs(x), 0);
    // Halfway through the range a pass takes half the share.
    check(fan(), bones("z", 1), 1 - 0.8 ** 3);
    // The evaluator returns to rest after a pose.
    assert.ok(place(bones("z", 2)).some((x: number): boolean => x !== 0));
    for (const x of place(REST)) assert.equal(Math.abs(x), 0);
  });

  test("the bone turned furthest works a fold, and overlapping folds take the larger share", (): void => {
    const idle: IAutoMovieMeshSkinCorrectives.ISwing = {
      ...bend({ x: -1, y: 0, z: 0 }), bone: "chassis",
    };
    const wide: IAutoMovieMeshSkinCorrectives.IFold = {
      ...FOLD,
      share: 0.7,
      passes: 2,
      swings: [idle, ...FOLD.swings],
    };
    check(fan([FOLD, wide]), bones("z", 1.7), 1 - 0.3 ** 2);
    // One that rests leaves the place to the other, however large its share.
    check(fan([FOLD, { ...wide, swings: [idle] }]), bones("z", 1.7), 1 - 0.6 ** 3);
  });

  test("a vertex that no fold may move stays, and so does its seam copy", (): void => {
    check(fan([FOLD], [0, 2, 3]), bones("z", 1.7), 0);
  });

  test("reuses precomputed fold topology across ordinary and wider folds without rescanning indices, skips sweeps on inactive poses, and matches under shuffled bones", (): void => {
    const baseMesh: IAutoMovieMesh = fan([FOLD]);
    const widerFold: IAutoMovieMeshSkinCorrectives.IFold = { ...FOLD, passes: 5, share: 0.6 };
    const widerMesh: IAutoMovieMesh = fan([widerFold]);

    let indexReads: number = 0;
    const rawIndices: number[] = Array.from(baseMesh.indices!);
    const countedIndices: number[] = new Proxy(rawIndices, {
      get(target: number[], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop))) ++indexReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const topology = prepareSkinFoldTopology({
      positions: baseMesh.positions,
      indices: countedIndices,
    });
    const buildReads: number = indexReads;
    assert.ok(buildReads > 0);

    // Reusing `topology` for both ordinary and wider fold setups does 0 extra mesh.indices reads.
    const ordinaryReuse = prepareSkinOffsets(
      { ...baseMesh, indices: countedIndices },
      REST,
      topology,
    );
    const widerReuse = prepareSkinOffsets(
      { ...widerMesh, indices: countedIndices },
      REST,
      topology,
    );
    assert.equal(indexReads, buildReads);

    const ordinaryFresh = prepareSkinOffsets(baseMesh, REST);
    const widerFresh = prepareSkinOffsets(widerMesh, REST);
    const posed = bones("z", 1.7);
    const shuffledPosed: IAutoMovieResolvedBone[] = [...posed].reverse();

    const ordRef = ordinaryFresh(posed);
    const ordOpt = ordinaryReuse(posed);
    const ordShuffled = ordinaryReuse(shuffledPosed);
    const wideRef = widerFresh(posed);
    const wideOpt = widerReuse(posed);
    for (let k: number = 0; k < ordRef.length; ++k) {
      assert.ok(Object.is(ordOpt[k], ordRef[k]));
      assert.ok(Object.is(ordShuffled[k], ordRef[k]));
      assert.ok(Object.is(wideOpt[k], wideRef[k]));
    }

    // Inactive pose produces zero offsets and zero neighbor sweeps.
    const inactive = ordinaryReuse(bones("z", 0.1));
    for (let k: number = 0; k < inactive.length; ++k) assert.equal(inactive[k], 0);
  });
});
