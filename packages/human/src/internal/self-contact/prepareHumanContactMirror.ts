import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanContactMirror } from "./IHumanContactMirror";

/**
 * Verify the bilateral symmetry of every baked contact joint pair once, so a
 * mirrored right-side joint can copy its baked in-betweens from the left bake
 * instead of baking independently.
 *
 * The geometry check welds each right region member's rest position quantized
 * to 1 µm and requires the reflected rest position of every left member to
 * hit one welded right vertex uniquely — a bijection per corresponding region
 * pair. The rig check requires every bone's rest transform to mirror
 * (positions negated in z, rotations conjugated by the reflection in either
 * quaternion sign), the flexing bones' effective flexion axes to mirror, and
 * their flexion rest frames and flexion limits to agree. Any failed check
 * yields `null` for the entry and both sides bake independently; the caller
 * additionally probes the copy against the right pipeline at sampled angles
 * and falls back the same way, so a false positive cannot ship.
 */
export function prepareHumanContactMirror(input: {
  /** Rest positions `[x, y, z, ...]` in metres. */
  positions: ArrayLike<number>;
  /** Each vertex's final contact region, or -1. */
  vertexRegions: ArrayLike<number>;
  /** Region number of each bone that takes part in contact. */
  numbers: ReadonlyMap<AutoMovieHumanoidBone, number>;
  skeleton: IAutoMovieSkeleton;
  restBones: readonly IAutoMovieResolvedBone[];
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
  /** Whether the bone's contact region has a fitted field. */
  hasField: (bone: AutoMovieHumanoidBone) => boolean;
  /** The baked joint entries, in bake order. */
  baked: readonly {
    bone: AutoMovieHumanoidBone;
    pairs: readonly (readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone])[];
  }[];
}): (IHumanContactMirror | null)[] {
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    input.skeleton.bones.map(
      (b: IAutoMovieBone): [AutoMovieHumanoidBone, IAutoMovieBone] => [
        b.bone,
        b,
      ],
    ),
  );
  const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    input.restBones.map(
      (
        b: IAutoMovieResolvedBone,
      ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [b.bone, b],
    ),
  );
  // The whole skeleton mirrors or no baked pair does: rest joint positions
  // negated in z and rest rotations conjugated by the reflection. Axial bones
  // map to themselves, so their positions sit on the plane and their
  // rotations are self-conjugate.
  let rigMirrored: boolean = true;
  for (const bone of input.skeleton.bones) {
    if (!rigMirrored) break;
    const mirror: IAutoMovieBone | undefined = bones.get(mirrorBone(bone.bone));
    const a: IAutoMovieResolvedBone | undefined = resolved.get(bone.bone);
    const b: IAutoMovieResolvedBone | undefined = resolved.get(
      mirrorBone(bone.bone),
    );
    if (mirror === undefined || a === undefined || b === undefined) {
      rigMirrored = false;
      break;
    }
    if (
      b.worldPosition.x !== a.worldPosition.x ||
      b.worldPosition.y !== a.worldPosition.y ||
      b.worldPosition.z !== -a.worldPosition.z
    ) {
      rigMirrored = false;
      break;
    }
    const qa = a.worldRotation;
    const qb = b.worldRotation;
    if (
      !(
        qb.x === -qa.x &&
        qb.y === -qa.y &&
        qb.z === qa.z &&
        qb.w === qa.w
      ) &&
      !(
        qb.x === qa.x &&
        qb.y === qa.y &&
        qb.z === -qa.z &&
        qb.w === -qa.w
      )
    ) {
      rigMirrored = false;
      break;
    }
  }
  // Reflection conjugates a rotation into R(axis, θ) ↦ R(M·axis, −θ), so the
  // mirror side flexes identically exactly when its axis is −M·axis: x and y
  // negated, z kept. Bone rest rotations cancel out of this relation because
  // the rig check already verified them conjugate.
  const mirroredAxis = (
    a: IAutoMovieVector3 | undefined,
    b: IAutoMovieVector3 | undefined,
  ): boolean =>
    a === undefined || b === undefined
      ? a === b
      : b.x === -a.x && b.y === -a.y && b.z === a.z;
  // Bucket vertices once across the regions referenced by `baked` so each
  // region-pair weld visits only its own members instead of scanning the
  // entire mesh twice per region.
  const regionCount: number = input.numbers.size;
  const neededRegions: Uint8Array = new Uint8Array(regionCount);
  let hasNeededRegion: boolean = false;
  if (rigMirrored) {
    for (const entry of input.baked) {
      for (const pair of entry.pairs) {
        const r0: number | undefined = input.numbers.get(pair[0]);
        const r1: number | undefined = input.numbers.get(pair[1]);
        if (r0 !== undefined && r0 >= 0 && r0 < regionCount) {
          neededRegions[r0] = 1;
          hasNeededRegion = true;
        }
        if (r1 !== undefined && r1 >= 0 && r1 < regionCount) {
          neededRegions[r1] = 1;
          hasNeededRegion = true;
        }
      }
    }
  }
  const regionStarts: Int32Array = new Int32Array(regionCount + 1);
  let totalNeeded: number = 0;
  if (hasNeededRegion) {
    const vertexCount: number = input.vertexRegions.length;
    for (let v: number = 0; v < vertexCount; ++v) {
      const r: number = input.vertexRegions[v]!;
      if (r >= 0 && r < regionCount && neededRegions[r] === 1) {
        regionStarts[r + 1] = regionStarts[r + 1]! + 1;
        ++totalNeeded;
      }
    }
    for (let r: number = 0; r < regionCount; ++r)
      regionStarts[r + 1] = regionStarts[r + 1]! + regionStarts[r]!;
  }
  const regionMembers: Int32Array = new Int32Array(totalNeeded);
  if (totalNeeded > 0) {
    const cursors: Int32Array = regionStarts.slice(0, regionCount);
    const vertexCount: number = input.vertexRegions.length;
    for (let v: number = 0; v < vertexCount; ++v) {
      const r: number = input.vertexRegions[v]!;
      if (r >= 0 && r < regionCount && neededRegions[r] === 1) {
        const at: number = cursors[r]!;
        regionMembers[at] = v;
        cursors[r] = at + 1;
      }
    }
  }
  return input.baked.map(
    (entry): IHumanContactMirror | null => {
      if (!rigMirrored || !entry.bone.startsWith("right")) return null;
      const sourceBone: AutoMovieHumanoidBone = mirrorBone(entry.bone);
      const source: number = input.baked.findIndex(
        (candidate): boolean => candidate.bone === sourceBone,
      );
      if (source < 0) return null;
      const left = input.baked[source]!;
      if (left.pairs.length !== entry.pairs.length) return null;
      for (let k: number = 0; k < left.pairs.length; ++k) {
        const lp = left.pairs[k]!;
        const rp = entry.pairs[k]!;
        if (rp[0] !== mirrorBone(lp[0]) || rp[1] !== mirrorBone(lp[1]))
          return null;
        // Field fitting must succeed on mirrored sides alike, or the vertex
        // sets the bake can move differ structurally.
        if (
          input.hasField(lp[0]) !== input.hasField(rp[0]) ||
          input.hasField(lp[1]) !== input.hasField(rp[1])
        )
          return null;
      }
      // Equal flexion limits, so one curve domain serves both sides.
      if (
        bones.get(entry.bone)?.constraint?.flexion?.max !==
        bones.get(sourceBone)?.constraint?.flexion?.max
      )
        return null;
      // Mirrored effective flexion axes at both override levels; when both
      // sides inherit the default it is symmetric itself (flexion about X).
      const boneL: IAutoMovieBone | undefined = bones.get(sourceBone);
      const boneR: IAutoMovieBone | undefined = bones.get(entry.bone);
      if (
        boneL === undefined ||
        boneR === undefined ||
        !mirroredAxis(boneL.axes?.flexion, boneR.axes?.flexion) ||
        !mirroredAxis(
          input.jointAxes[sourceBone]?.flexion,
          input.jointAxes[entry.bone]?.flexion,
        )
      )
        return null;
      const frameL = input.restFrames[sourceBone]?.flexion;
      const frameR = input.restFrames[entry.bone]?.flexion;
      if (frameL === undefined || frameR === undefined) {
        if (frameL !== frameR) return null;
      } else if (
        frameL.sign !== frameR.sign || frameL.neutral !== frameR.neutral
      )
        return null;
      // Weld each mirrored region correspondence: every right member's
      // quantized rest position unique, every reflected left member hitting
      // one exactly. Each region welds alone so seam-duplicate vertices of
      // neighbouring regions cannot collide.
      const vertexMirror: Int32Array = new Int32Array(
        input.vertexRegions.length,
      ).fill(-1);
      const hit: Int32Array = new Int32Array(input.vertexRegions.length).fill(
        -1,
      );
      const weldRegion = (regionL: number, regionR: number): boolean => {
        const startL: number = regionStarts[regionL]!;
        const endL: number = regionStarts[regionL + 1]!;
        const startR: number = regionStarts[regionR]!;
        const endR: number = regionStarts[regionR + 1]!;
        if (endR - startR !== endL - startL) return false;
        const weld: Map<bigint, number> = new Map();
        for (let idx: number = startR; idx < endR; ++idx) {
          const v: number = regionMembers[idx]!;
          const off: number = 3 * v;
          const key: bigint = weldKey(
            input.positions[off]!,
            input.positions[off + 1]!,
            input.positions[off + 2]!,
          );
          if (weld.has(key)) return false;
          weld.set(key, v);
        }
        for (let idx: number = startL; idx < endL; ++idx) {
          const v: number = regionMembers[idx]!;
          const off: number = 3 * v;
          const key: bigint = weldKey(
            input.positions[off]!,
            input.positions[off + 1]!,
            -input.positions[off + 2]!,
          );
          const w: number | undefined = weld.get(key);
          if (w === undefined || hit[w] !== -1) return false;
          hit[w] = v;
          vertexMirror[v] = w;
        }
        return true;
      };
      for (let k: number = 0; k < left.pairs.length; ++k) {
        const lp = left.pairs[k]!;
        const rp = entry.pairs[k]!;
        if (
          !weldRegion(
            input.numbers.get(lp[0])!,
            input.numbers.get(rp[0])!,
          ) ||
          !weldRegion(
            input.numbers.get(lp[1])!,
            input.numbers.get(rp[1])!,
          )
        )
          return null;
      }
      return { source, vertexMirror };
    },
  );
}

/** Anatomical opposite of a sided bone name; axial bones map to themselves. */
function mirrorBone(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
  if (bone.startsWith("left"))
    return `right${bone.slice(4)}` as AutoMovieHumanoidBone;
  if (bone.startsWith("right"))
    return `left${bone.slice(5)}` as AutoMovieHumanoidBone;
  return bone;
}

/**
 * One welded rest coordinate triple as a two's-complement bigint key, each
 * axis quantized to 1 µm. `Math.round` halves round toward +inf, so the
 * caller quantizes the reflected coordinate directly rather than negating a
 * quantized one.
 */
function weldKey(x: number, y: number, z: number): bigint {
  const qx: bigint = BigInt(Math.round(x * 1e6)) & 0xffffffffn;
  const qy: bigint = BigInt(Math.round(y * 1e6)) & 0xffffffffn;
  const qz: bigint = BigInt(Math.round(z * 1e6)) & 0xffffffffn;
  return (qx << 64n) | (qy << 32n) | qz;
}
