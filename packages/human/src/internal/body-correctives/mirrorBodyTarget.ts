import type {
  IAutoMovieMeshSkin,
  IAutoMovieQuaternion,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Tolerance for mirrored rest bone coordinates and unit axes, metres / radians. */
const TOLERANCE: number = 1e-6;

/** Swap the leading `left` / `right` side prefix on a bone or joint name, if present. */
export function mirrorBoneName(name: string): string | undefined {
  if (name.startsWith("right")) return `left${name.slice(5)}`;
  if (name.startsWith("left")) return `right${name.slice(4)}`;
  return undefined;
}

/** Whether every vertex of the skin has an exact sagittal partner with mirrored face fan. */
export function isFullMirror(
  partners: Int32Array | undefined,
): partners is Int32Array {
  if (partners === undefined || partners.length === 0) return false;
  for (let i: number = 0; i < partners.length; ++i)
    if (partners[i]! < 0) return false;
  return true;
}

/** Whether `b` is the sagittal reflection `(x, y, -z)` of `a` in skin coordinates (forward, up, right). */
export function isSagittalMirrorVec(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  tol: number = TOLERANCE,
): boolean {
  return (
    Math.abs(a.x - b.x) <= tol &&
    Math.abs(a.y - b.y) <= tol &&
    Math.abs(a.z + b.z) <= tol
  );
}

/** Whether `b` matches the sagittal reflection of `a` up to sign (for unsigned axes). */
export function isSagittalMirrorDir(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  tol: number = TOLERANCE,
): boolean {
  return (
    isSagittalMirrorVec(a, b, tol) ||
    (Math.abs(a.x + b.x) <= tol &&
      Math.abs(a.y + b.y) <= tol &&
      Math.abs(a.z - b.z) <= tol)
  );
}

/** Whether quaternion `b` represents the sagittal reflection `(-qx, -qy, qz, qw)` of `a` (up to `±q`). */
export function isSagittalMirrorQuat(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  tol: number = TOLERANCE,
): boolean {
  const same: boolean =
    Math.abs(-a.x - b.x) <= tol &&
    Math.abs(-a.y - b.y) <= tol &&
    Math.abs(a.z - b.z) <= tol &&
    Math.abs(a.w - b.w) <= tol;
  if (same) return true;
  return (
    Math.abs(a.x - b.x) <= tol &&
    Math.abs(a.y - b.y) <= tol &&
    Math.abs(-a.z - b.z) <= tol &&
    Math.abs(-a.w - b.w) <= tol
  );
}

/**
 * Whether every vertex in `vertices` has skin weights that are the exact sagittal mirror
 * of its partner's weights (with `left*` and `right*` joint slots swapped).
 */
export function isMirroredSkinWeights(
  skin: IAutoMovieMeshSkin,
  partners: Int32Array,
  vertices: ArrayLike<number>,
  tol: number = TOLERANCE,
): boolean {
  const stride: number = skin.influences ?? 4;
  const joints: readonly string[] = skin.joints;
  const indexByName: ReadonlyMap<string, number> = new Map(
    joints.map((name, i): [string, number] => [name, i]),
  );
  const mirrorSlot: Int32Array = new Int32Array(joints.length);
  for (let i: number = 0; i < joints.length; ++i) {
    const other: string | undefined = mirrorBoneName(joints[i]!);
    mirrorSlot[i] = other === undefined ? i : (indexByName.get(other) ?? -1);
  }
  const { boneIndices, weights } = skin;
  for (let k: number = 0; k < vertices.length; ++k) {
    const v: number = vertices[k]!;
    const w: number = partners[v]!;
    if (w < 0) return false;
    const baseV: number = stride * v;
    const baseW: number = stride * w;
    for (let s: number = 0; s < stride; ++s) {
      const wv: number = weights[baseV + s]!;
      if (wv <= tol) continue;
      const expected: number = mirrorSlot[boneIndices[baseV + s]!]!;
      if (expected < 0) return false;
      let matched: number = 0;
      for (let t: number = 0; t < stride; ++t)
        if (boneIndices[baseW + t] === expected) matched += weights[baseW + t]!;
      if (Math.abs(matched - wv) > tol) return false;
    }
    for (let t: number = 0; t < stride; ++t) {
      const ww: number = weights[baseW + t]!;
      if (ww <= tol) continue;
      const expected: number = mirrorSlot[boneIndices[baseW + t]!]!;
      if (expected < 0) return false;
      let matched: number = 0;
      for (let s: number = 0; s < stride; ++s)
        if (boneIndices[baseV + s] === expected) matched += weights[baseV + s]!;
      if (Math.abs(matched - ww) > tol) return false;
    }
  }
  return true;
}

/**
 * Whether any rig couplings touching `leftId` or `rightId` are exact left/right mirrors
 * (checked by canonicalizing `left*` / `right*` names in serialized coupling definitions).
 */
export function hasMirroredCouplings(
  rig: IAutoMovieSkinRig,
  leftId: string,
  rightId: string,
): boolean {
  const couplings = rig.rig.couplings ?? [];
  if (couplings.length === 0) return true;
  const swapName = (text: string): string =>
    text.startsWith("left")
      ? `right${text.slice(4)}`
      : text.startsWith("right")
        ? `left${text.slice(5)}`
        : text;
  const canonical = (value: unknown, swap: boolean): unknown => {
    if (typeof value === "string") return swap ? swapName(value) : value;
    if (Array.isArray(value)) return value.map((item) => canonical(item, swap));
    if (value !== null && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value))
        out[key] = canonical(item, swap);
      return out;
    }
    return value;
  };
  const touches = (entry: unknown, id: string): boolean =>
    JSON.stringify(entry).includes(`"${id}"`);
  const leftKeys: string[] = couplings
    .filter((entry) => touches(entry, leftId))
    .map((entry) => JSON.stringify(canonical(entry, true)))
    .sort();
  const rightKeys: string[] = couplings
    .filter((entry) => touches(entry, rightId))
    .map((entry) => JSON.stringify(canonical(entry, false)))
    .sort();
  if (leftKeys.length !== rightKeys.length) return false;
  for (let i: number = 0; i < leftKeys.length; ++i)
    if (leftKeys[i] !== rightKeys[i]) return false;
  return true;
}
