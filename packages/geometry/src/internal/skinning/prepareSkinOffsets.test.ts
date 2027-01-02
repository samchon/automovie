import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySkinning } from "../../skinning/AutoMovieGeometrySkinning";
import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
import { multiply } from "../rotation/quaternion";
import { prepareFoldOffsets } from "./prepareFoldOffsets";
import { prepareSkinBlend } from "./prepareSkinBlend";
import { prepareSkinContact } from "./prepareSkinContact";
import { prepareSkinFoldTopology } from "./prepareSkinFoldTopology";
import { prepareSkinMesh } from "./prepareSkinMesh";
import { prepareSkinOffsets } from "./prepareSkinOffsets";
import { resolveFoldGroups } from "./resolveFoldGroups";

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

test("dual normalization follows distinct ordered rows requested in each pose", () => {
  for (const count of [32, 64])
    for (const distinct of [1, 2, count]) {
      const vertices = Array.from({ length: count }, (_, i) => i);
      const mesh: IAutoMovieMesh = {
        positions: vertices.flatMap((i) => [i, 1, -i]),
        indices: null, normals: null, uvs: null,
        skin: {
          method: "dual-quaternion", influences: 2, joints: ["chassis", "mast"],
          boneIndices: vertices.flatMap((i) => distinct === 2 && i % 2 ? [1, 0] : [0, 1]),
          weights: vertices.flatMap((i) => distinct === count ? [i + 1, count - i]
            : i % 4 < 2 ? [1, 3] : [0.25, 0.75]),
        },
        targets: [{ name: "shift", indices: [0], positions: [0, 1, 0], normals: null }],
      };
      const evaluate = prepareSkinBlend(mesh, REST, undefined);
      const into = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, REST);
      const out = new Float64Array(3 * count);
      const matrices = new Float64Array(9 * count);
      const sqrt = Math.sqrt;
      for (const pose of [bones("z", 1.25), REST, bones("z", -1.25)]) {
        const read = evaluate(pose);
        let normalizations = 0;
        Math.sqrt = (value) => { ++normalizations; return sqrt(value); };
        try {
          read(undefined, matrices, out, [0.5]);
        } finally {
          Math.sqrt = sqrt;
        }
        assert.equal(normalizations, distinct);
        assert.deepEqual(out, into(pose, new Float64Array(out.length), [0.5]));
        const subset = Int32Array.of(0, 2, 4);
        const sparse = evaluate(pose);
        normalizations = 0;
        Math.sqrt = (value) => { ++normalizations; return sqrt(value); };
        try {
          sparse(subset, matrices);
          if (distinct < count) sparse(subset, undefined, out, [-1]);
        } finally {
          Math.sqrt = sqrt;
        }
        assert.equal(normalizations, distinct === count ? 3 : 1);
        if (distinct < count) {
          const full = into(pose, new Float64Array(out.length), [-1]);
          assert.deepEqual(out, full);
        }
      }
    }
});

for (const method of ["linear", "dual-quaternion"] as const)
  test(`shared ${method} rows preserve individual offsets, normals and residuals`, () => {
    const source = fan();
    const vertices = Array.from({ length: 8 }, (_, i) => i);
    // Three unused ordinals distinguish the direct control rows without
    // changing any contribution to the weighted transform.
    const skin = (unique: boolean): IAutoMovieMesh => ({
      ...source,
      skin: {
        ...source.skin!, method, influences: 5,
        boneIndices: vertices.flatMap((v) => [0, 1, ...(unique
          ? [v & 1, (v >> 1) & 1, (v >> 2) & 1] : [0, 0, 0])]),
        weights: vertices.flatMap(() => [0.25, 0.75, 0, 0, 0]),
      },
      targets: [{ name: "tip", indices: [0, 3], positions: [1, 0, 0, 0, 2, 0], normals: null }],
    });
    const pose = bones("z", 1.5).map((b) => ({ ...b, worldPosition: { x: 2, y: 3, z: 1 } }));
    const offsets = AutoMovieGeometrySkinning.prepareSkinOffsets(skin(false), REST)(pose);
    assert.ok(offsets.some((x) => x !== 0));
    const check = (mesh: IAutoMovieMesh) => {
      const points = new Float64Array(24).fill(42);
      const matrices = new Float64Array(18);
      const normals = new Float64Array(24);
      const vectors = new Float64Array(24).fill(42);
      const read = prepareSkinBlend(mesh, REST, undefined)(pose, { weights: [0.5], vectors }, offsets);
      read([0, 3], matrices);
      assert.ok(vectors.every((v) => v === 42));
      read([0, 1], undefined, points, [0.25], Uint8Array.of(1, 0));
      read([3], undefined, points, [0.25]);
      for (let axis = 0; axis < 3; ++axis) {
        assert.equal(vectors[axis], matrices[3 * axis]! * 0.5 + 0);
        assert.equal(vectors[9 + axis], matrices[10 + 3 * axis]! + 0);
        assert.equal(points[3 + axis], 42);
        assert.equal(vectors[3 + axis], 42);
      }
      const selected = Int32Array.of(0, 3);
      const publicPoints = new Float64Array(24).fill(42);
      const into = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, REST);
      into(pose, publicPoints, [0.25], selected, offsets);
      assert.deepEqual(publicPoints, points);
      AutoMovieGeometrySkinning.prepareSkinNormals(mesh, selected, REST)(pose, offsets, normals);
      return { points, matrices, vectors, normals };
    };
    assert.deepEqual(check(skin(false)), check(skin(true)));
  });

for (const method of ["linear", "dual-quaternion"] as const)
  test(`${method} prepares folds once and evaluates only poses needing displacements`, () => {
    const source = fan();
    const mesh = { ...source, skin: { ...source.skin!, method } };
    const posed = bones("z", 1.5);
    const requests: (number[] | null)[] = [];
    const work = { builds: 0, poses: 0 };
    const evaluate = prepareSkinBlend(mesh, REST, (skin, rest) => {
      ++work.builds;
      const offsets = prepareFoldOffsets(skin, rest);
      return (bones, transforms, requested) => {
        ++work.poses;
        requests.push(requested === undefined ? null : Array.from(requested));
        return offsets.evaluate(bones, transforms, requested);
      };
    });
    const out = new Float64Array(mesh.positions.length);
    const expected = prepareSkinOffsets(mesh, REST)(posed);
    evaluate(posed)([0], new Float64Array(9));
    evaluate(posed, undefined, expected)(undefined, undefined, out);
    const full = out.slice();
    assert.deepEqual(work, { builds: 0, poses: 0 });
    const read = evaluate(posed);
    out.fill(0);
    read([0], undefined, out);
    assert.deepEqual(out.slice(0, 3), full.slice(0, 3));
    assert.deepEqual(out.slice(3), new Float64Array(out.length - 3));
    assert.deepEqual(work, { builds: 1, poses: 1 });
    read([1, 2, 3, 4, 5, 6, 7], undefined, out);
    assert.deepEqual(out, full);
    assert.deepEqual(out.slice(0, 3), out.slice(3, 6));
    assert.deepEqual(requests, [[0], [1, 2, 3, 4, 5, 6, 7]]);
    assert.deepEqual(work, { builds: 1, poses: 2 });
    evaluate(REST)(undefined, undefined, out);
    assert.notDeepEqual(out, full);
    assert.deepEqual(work, { builds: 1, poses: 3 });
    evaluate(posed)(undefined, undefined, out);
    assert.deepEqual(out, full);
    assert.deepEqual(requests, [[0], [1, 2, 3, 4, 5, 6, 7], null, null]);
    assert.deepEqual(work, { builds: 1, poses: 4 });
  });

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

test("shuffled folds read each fallback bone name once before the rest pose exits", () => {
  const place = prepareSkinOffsets(fan(), REST);
  const counts = [8, 16].map((n) => {
    let reads = 0;
    const extra = Array.from({ length: n }, (_, i) => ({
      ...REST[0]!, get bone() { ++reads; return String(i); },
    }));
    const offsets = place([...extra, ...REST, bones("z", 2)[1]!]);
    assert.ok(offsets.every((value) => value === 0));
    return reads;
  });
  assert.deepEqual(counts, [10, 18]);
});

describe("prepareSkinOffsets", (): void => {
  test("clears the last active rows without rescanning every possible fold vertex", () => {
    const mesh: IAutoMovieMesh = fan([FOLD, {
      ...FOLD, center: { x: 1, y: 0, z: 0 },
      swings: [bend({ x: 1, y: 0, z: 0 })],
    }]);
    const poses = [bones("z", -1.2), bones("z", 1.3), REST, bones("z", -1.2)];
    const expected = poses.map((pose) => prepareSkinOffsets(mesh, REST)(pose));
    assert.ok(expected[0]!.some((x) => x !== 0));
    assert.ok(expected[1]!.some((x) => x !== 0));
    assert.deepEqual(expected[2], new Float64Array(mesh.positions.length));
    const correctives = mesh.skin!.correctives!;
    let reads: number = 0;
    const moved = new Proxy(correctives.moved, {
      get(array, key): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(array, key);
      },
    });
    const skin = { ...mesh.skin!, correctives: { ...correctives, moved } };
    const solve = prepareSkinOffsets({ ...mesh, skin }, REST);
    assert.deepEqual(solve(REST), expected[2]);
    assert.equal(reads, 0);
    assert.deepEqual(solve(poses[0]!), expected[0]);
    assert.equal(reads, moved.length);
    reads = 0;
    for (const [i, pose] of poses.entries()) assert.deepEqual(solve(pose), expected[i]);
    assert.equal(reads, 0);
  });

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

  test("the bone turned furthest works a fold, and each pass takes the larger share of the folds with passes left", (): void => {
    const idle: IAutoMovieMeshSkinCorrectives.ISwing = {
      ...bend({ x: -1, y: 0, z: 0 }), bone: "chassis",
    };
    const wide: IAutoMovieMeshSkinCorrectives.IFold = {
      ...FOLD,
      share: 0.7,
      passes: 2,
      swings: [idle, ...FOLD.swings],
    };
    // Two passes of the wide fold leave the third one to the other.
    for (const folds of [[FOLD, wide], [wide, FOLD]])
      check(fan(folds), bones("z", 1.7), 1 - 0.3 ** 2 * 0.6);
    // One that rests leaves the place to the other, however large its share.
    check(fan([FOLD, { ...wide, swings: [idle] }]), bones("z", 1.7), 1 - 0.6 ** 3);
  });

  test("two folds with other passes change places in a pose without a jump", (): void => {
    const late: IAutoMovieMeshSkinCorrectives.IFold = { ...FOLD, share: 0.7, passes: 2, from: 1, to: 2 };
    /** What a fold takes of the way in one pass at a bend. */
    const each = ({ share, from, to }: IAutoMovieMeshSkinCorrectives.IFold, bend: number): number => {
      const t: number = Math.min(1, Math.max(0, (bend - from) / (to - from)));
      return share * t * t * (3 - 2 * t);
    };
    let [below, above]: [number, number] = [1.3, 1.7];
    while (above - below > 1e-7) {
      const middle: number = (below + above) / 2;
      if (each(late, middle) < each(FOLD, middle)) below = middle;
      else above = middle;
    }
    for (const folds of [[FOLD, late], [late, FOLD]]) {
      const mesh: IAutoMovieMesh = fan(folds);
      // Below the change the first fold spends its three passes. Above it the late one spends two
      // and leaves the third pass to the other.
      for (const bend of [1.3, below])
        check(mesh, bones("z", bend), 1 - (1 - each(FOLD, bend)) ** 3);
      for (const bend of [above, 1.7])
        check(mesh, bones("z", bend), 1 - (1 - each(late, bend)) ** 2 * (1 - each(FOLD, bend)));
      const place = prepareSkinMesh(mesh, REST);
      const [before, after]: number[][] = [place(bones("z", below)), place(bones("z", above))];
      for (let k: number = 0; k < before!.length; ++k)
        assert.ok(Math.abs(before![k]! - after![k]!) < 1e-6, `component ${k}`);
    }
  });

  test("a nearly collapsed blend tells how far its fold stays short, and an ordinary one tells nothing", (): void => {
    const degree: number = Math.PI / 180;
    const mesh: IAutoMovieMesh = fan();
    const folds = prepareFoldOffsets(mesh, REST);
    const contact = prepareSkinContact({ mesh, rest: REST });
    const missAt = (posed: IAutoMovieResolvedBone[]) =>
      contact.evaluate({ bones: posed, outPositions: new Float32Array(24) }).missed;
    const posed: IAutoMovieResolvedBone[] = bones("z", 179.9 * degree);
    const before: number[] = bare(posed);
    const after: number[] = prepareSkinMesh(mesh, REST)(posed);
    // Three passes ask for this share of the way from the centre to the mean of the ring.
    const way: number[] = [0, 1, 2].map((k): number =>
      (1 - 0.6 ** 3) * ([2, 3, 4, 5, 6, 7].reduce((sum, v): number => sum + before[3 * v + k]! / 6, 0) - before[k]!));
    const left: number = Math.hypot(...way.map((x, k): number => before[k]! + x - after[k]!));
    // The blend shrinks this way by sin(0.05 deg). The default gain peaks at scale 1/32.
    const ratio: number = 32 * Math.sin(0.05 * degree);
    const expected: number = Math.hypot(way[0]!, way[1]!) / (ratio * ratio + 1);
    assert.ok(expected > 0.1);
    folds.offsets(posed);
    assert.ok(Math.abs(folds.short - left) < 1e-9, `${folds.short} instead of ${left}`);
    assert.ok(Math.abs(folds.short - expected) < 1e-9, `${folds.short} instead of ${expected}`);
    assert.equal(missAt(posed)!.short, folds.short);
    // A strain of no width corrects nothing, so its readers hand on the distance of the folds alone.
    const strained: IAutoMovieMesh = { ...mesh, skin: { ...mesh.skin!, strain: { maximum: 2, radii: [0, 0] } } };
    const { instantiate, instantiatePositions } = prepareMeshContact(strained, REST);
    const { skin, project } = instantiatePositions();
    assert.equal(skin(posed, new Float64Array(24))!.short, folds.short);
    assert.equal(project(posed, new Float64Array(24))!.short, folds.short);
    assert.equal(instantiate()(posed).missed!.short, folds.short);
    const near = bones("z", 179.4 * degree);
    folds.offsets(near);
    const across = 32 * Math.sin(0.3 * degree);
    const ring = bare(near);
    const transverse = [0, 1].map((k) =>
      (1 - 0.6 ** 3) * ([2, 3, 4, 5, 6, 7].reduce((sum, v) => sum + ring[3 * v + k]! / 6, 0) - ring[k]!));
    assert.ok(Math.abs(folds.short - Math.hypot(...transverse) / (1 + across * across)) < 1e-9);
    assert.equal(missAt(near)!.short, folds.short);
    for (const clear of [bones("z", 170 * degree), REST]) {
      folds.offsets(clear);
      assert.equal(folds.short, 0);
      assert.equal(missAt(clear), undefined);
    }
  });

  test("a read of some vertices fairs them alone to the bits of the whole fold", (): void => {
    // Two fans ten metres apart share no edge, so neither depends on the other.
    const one: IAutoMovieMesh = fan();
    const skin = one.skin!;
    let far: number = 0;
    const positions: number[] = [...one.positions, ...one.positions.map((x, i): number => (i % 3 === 0 ? x + 10 : x))];
    const two: IAutoMovieMesh = {
      ...one,
      positions: new Proxy(positions, {
        get(target, key, receiver): unknown {
          if (typeof key === "string" && /^[0-9]+$/u.test(key) && Number(key) >= 24) ++far;
          return Reflect.get(target, key, receiver);
        },
      }),
      indices: [...one.indices!, ...one.indices!.map((v: number): number => v + 8)],
      skin: {
        ...skin,
        boneIndices: [...skin.boneIndices, ...skin.boneIndices],
        weights: [...skin.weights, ...skin.weights],
        correctives: {
          moved: Array.from({ length: 16 }, (_, v): number => v),
          folds: [FOLD, { ...FOLD, center: { x: 10, y: 0.3, z: 0 } }],
        },
      },
    };
    const folds = prepareFoldOffsets(two, REST);
    const posed: IAutoMovieResolvedBone[] = bones("z", 1.7);
    const whole: number[] = [...folds.offsets(posed)];
    assert.ok(whole.slice(0, 24).some((x: number): boolean => x !== 0));
    for (const requested of [[0], [1], [2], [0, 5]]) {
      far = 0;
      const some: Float64Array = folds.evaluate(posed, undefined, requested);
      assert.equal(far, 0, `reads of the other fan for ${requested.join()}`);
      // The two centres are one point, so its seam copy moves with it.
      const asked: number[] = requested.some((v: number): boolean => v < 2) ? [...requested, 0, 1] : requested;
      for (let v: number = 0; v < 16; ++v)
        for (const axis of [0, 1, 2])
          assert.ok(
            Object.is(some[3 * v + axis], asked.includes(v) ? whole[3 * v + axis] : 0),
            `vertex ${v} axis ${axis} for ${requested.join()}`,
          );
    }
    assert.deepEqual([...folds.offsets(posed)], whole);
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

/** Opposite triangles in metres meet at two independent render vertices. */
function oppositeFans(moved: number[] = [0, 3]): IAutoMovieMesh {
  return {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, -1, 0],
    indices: [0, 1, 2, 3, 4, 5],
    normals: null,
    uvs: null,
    physicalVertices: {
      sources: [{ domain: "sheet", id: 4, count: 6 }],
      vertices: [0, 1, 2, 3, 4, 5],
    },
    skin: {
      influences: 1, joints: ["chassis", "mast"],
      boneIndices: [0, 0, 0, 0, 0, 0], weights: [1, 1, 1, 1, 1, 1],
      correctives: {
        moved,
        folds: [{
          center: { x: 0, y: 0, z: 0 }, radius: { x: 0.25, y: 0.25, z: 0.25 },
          share: 0.5, passes: 1, plateau: 0.38, from: 0.1, to: 1,
          swings: [{
            bone: "mast", parent: "chassis", axis: { x: 1, y: 0, z: 0 },
            toward: { x: 0, y: 1, z: 0 },
          }],
        }],
      },
    },
  };
}

test("separate folds follow their own triangles on indexed and expanded skins", () => {
  const rest: IAutoMovieResolvedBone[] = ["chassis", "mast"].map((bone) => ({
    bone, localRotation: STILL, worldRotation: STILL, worldPosition: { x: 0, y: 0, z: 0 },
  }));
  const turn: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const posed: IAutoMovieResolvedBone[] = [rest[0]!, { ...rest[1]!, localRotation: turn, worldRotation: turn }];
  for (const moved of [[0], [0, 3]]) {
    const mesh: IAutoMovieMesh = oppositeFans(moved);
    const wanted: Float64Array = new Float64Array(18);
    wanted[0] = wanted[1] = 0.25;
    if (moved.length === 2) wanted[9] = wanted[10] = -0.25;
    for (const indices of [mesh.indices, null]) {
      const surface: IAutoMovieMesh = { ...mesh, indices };
      const { groups, offsets } = AutoMovieGeometrySkinning.prepareFoldOffsets(surface, rest);
      assert.deepEqual([...groups], [0, 1, 2, 3, 4, 5]);
      groups.fill(0);
      assert.deepEqual(offsets(posed), wanted);
      assert.deepEqual(offsets(rest), new Float64Array(18));
      assert.deepEqual(offsets([...posed].reverse()), wanted);
      const topology = prepareSkinFoldTopology(surface);
      assert.deepEqual(prepareSkinOffsets(surface, rest, topology)(posed), wanted);
      assert.deepEqual(AutoMovieGeometrySkinning.prepareSkinOffsets(surface, rest)(posed), wanted);
      const seam: IAutoMovieMesh = {
        ...surface,
        physicalVertices: { ...surface.physicalVertices!, vertices: [0, 1, 2, 0, 4, 5] },
      };
      // Opposing fans cancel when both copies move. A fixed copy pins both.
      for (const saved of [undefined, topology, prepareSkinFoldTopology(seam)])
        assert.deepEqual(prepareSkinOffsets(seam, rest, saved)(posed), new Float64Array(18));
    }
  }
});

test("omitted fold sources weld exact rest positions while nulls use the mesh distance", () => {
  const mesh: IAutoMovieMesh = oppositeFans();
  const both = (): number[] => [...resolveFoldGroups(mesh)];
  const separate: number[] = [0, 1, 2, 3, 4, 5];
  const together: number[] = [0, 1, 2, 0, 3, 4];
  mesh.physicalVertices!.vertices[3] = null;
  assert.deepEqual(both(), separate);
  mesh.physicalVertices!.vertices[0] = null;
  mesh.positions[9] = 5e-13;
  assert.deepEqual(both(), together);
  delete mesh.physicalVertices;
  assert.deepEqual(both(), separate);
  mesh.positions[9] = -0;
  assert.deepEqual(both(), together);
  mesh.physicalVertices = { sources: [{ domain: "a", id: 0, count: 6 }], vertices: [0, 1, 2, 0, 4, 5] };
  mesh.positions[9] = 5e-12;
  assert.throws(both, /aliases stand at different points/);
  mesh.physicalVertices.vertices[3] = 3;
  mesh.physicalVertices.sources[0]!.domain = " ";
  assert.throws(both, /physicalVertices/);
  mesh.physicalVertices.sources[0]!.domain = "a";
  assert.deepEqual(both(), separate);
});

test("one ordered source run needs one reference read per vertex and no spatial search", () => {
  for (const count of [6, 12]) {
    let reads: number = 0;
    const vertices: number[] = Array.from({ length: count }, (_, i: number) => i);
    const positions: number[] = Array<number>(3 * count).fill(0);
    for (let i: number = 0; i < count; ++i) {
      Object.defineProperty(vertices, i, { get(): number { ++reads; return i; } });
      Object.defineProperty(positions, 3 * i, { get(): number { throw new Error("read an unrelated position"); } });
    }
    const groups: Int32Array = resolveFoldGroups({
      positions, physicalVertices: { sources: [{ domain: "plate", id: 0, count }], vertices },
    });
    assert.equal(reads, count);
    assert.deepEqual([...groups], Array.from({ length: count }, (_, i: number) => i));
  }
});

test("a folded vertex inverts a realizable 33 to 31 half turn blend before the next rest pose", () => {
  const surface = oppositeFans([0]);
  const rest: IAutoMovieResolvedBone[] = ["chassis", "mast", "turn"].map((bone) => ({
    bone, localRotation: STILL, worldRotation: STILL, worldPosition: { x: 0, y: 0, z: 0 },
  }));
  const quarter = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const half = { x: 1, y: 0, z: 0, w: 0 };
  const pose = [rest[0]!, { ...rest[1]!, localRotation: quarter, worldRotation: quarter },
    { ...rest[2]!, localRotation: half, worldRotation: half }];
  const skin: IAutoMovieMesh = {
    ...surface, skin: {
      ...surface.skin!, method: "linear", joints: ["chassis", "mast", "turn"], influences: 2,
      boneIndices: [0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2],
      weights: [33 / 64, 31 / 64, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    },
  };
  // The half-share umbrella step is (1/4,1/4,0). Only y is compressed in this plane.
  const expected = new Float64Array(18);
  expected[0] = 0.25;
  expected[1] = 4;
  const fold = AutoMovieGeometrySkinning.prepareFoldOffsets(skin, rest);
  assert.deepEqual(fold.offsets(pose), expected);
  assert.equal(fold.short, 0.125);
  assert.deepEqual(fold.offsets(rest), new Float64Array(18));
  assert.deepEqual(fold.offsets(pose), expected);
  assert.deepEqual(AutoMovieGeometrySkinning.prepareSkinOffsets(skin, rest)(pose), expected);
});
