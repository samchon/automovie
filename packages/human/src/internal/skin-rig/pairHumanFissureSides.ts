/**
 * Pair coincident closed-fissure vertices (such as touching upper and lower lip
 * or eyelid rims) that `pairHumanSides` leaves unpaired (`-1`) because two
 * distinct sheets share the same `(x, y, z)` coordinates.
 *
 * Each unmatched vertex at a fissure site is paired only when:
 * 1. Its incident triangle fan is non-empty,
 * 2. Exactly one unmatched candidate at `(x, y, -z)` (or itself when `z === 0`)
 *    has an exact reflected oriented triangle fan (and vice versa), and
 * 3. Every triangle `(v, a, b)` around every newly paired vertex has the exact
 *    vertex-ID reflected triangle `(partners[v], partners[b], partners[a])`
 *    around `partners[v]` with matching multiplicity.
 *
 * Orphan duplicate vertices (zero incident triangles) and genuinely ambiguous
 * overlapping fans remain `-1`.
 *
 * @param positions Rest vertex coordinates `(x, y, z)` in metres.
 * @param indices Mesh triangle indices, three per triangle.
 * @param partners Mutable partner table from `pairHumanSides`, updated in place.
 * @returns Number of vertices newly paired.
 */
export function pairHumanFissureSides(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  partners: Int32Array,
): number {
  const count: number = partners.length;
  if (count === 0 || indices.length === 0) return 0;

  // Quick scan: collect only currently unpaired vertices.
  const unmatched: number[] = [];
  for (let v: number = 0; v < count; ++v)
    if (partners[v] === -1) unmatched.push(v);
  if (unmatched.length === 0) return 0;

  // Group unpaired vertices by exact `(x, y, |z|)` (normalizing `-0` to `+0`).
  const posByKey: Map<string, number[]> = new Map();
  const negByKey: Map<string, number[]> = new Map();
  const isMedianKey: Set<string> = new Set();

  for (let i: number = 0; i < unmatched.length; ++i) {
    const v: number = unmatched[i]!;
    const rawX: number = positions[3 * v]!;
    const rawY: number = positions[3 * v + 1]!;
    const rawZ: number = positions[3 * v + 2]!;
    if (!Number.isFinite(rawX) || !Number.isFinite(rawY) || !Number.isFinite(rawZ))
      continue;
    const x: number = rawX === 0 ? 0 : rawX;
    const y: number = rawY === 0 ? 0 : rawY;
    const az: number = rawZ === 0 ? 0 : rawZ < 0 ? -rawZ : rawZ;
    const key: string = `${x},${y},${az}`;
    if (az === 0) {
      isMedianKey.add(key);
      let list = posByKey.get(key);
      if (list === undefined) {
        list = [];
        posByKey.set(key, list);
      }
      list.push(v);
    } else if (rawZ > 0) {
      let list = posByKey.get(key);
      if (list === undefined) {
        list = [];
        posByKey.set(key, list);
      }
      list.push(v);
    } else {
      let list = negByKey.get(key);
      if (list === undefined) {
        list = [];
        negByKey.set(key, list);
      }
      list.push(v);
    }
  }

  // Keep only sites that have candidate mirror partners (median with 2+
  // coincident sheets, or off-plane with vertices on both `+z` and `-z`).
  const activeKeys: string[] = [];
  const interested: Uint8Array = new Uint8Array(count);
  for (const [key, posList] of posByKey) {
    if (isMedianKey.has(key)) {
      if (posList.length < 2) continue;
      activeKeys.push(key);
      for (const v of posList) interested[v] = 1;
    } else {
      const negList: number[] | undefined = negByKey.get(key);
      if (negList === undefined || negList.length === 0) continue;
      // Only handle genuine coincident-fissure sites (2+ on at least one side).
      if (posList.length < 2 && negList.length < 2) continue;
      activeKeys.push(key);
      for (const v of posList) interested[v] = 1;
      for (const w of negList) interested[w] = 1;
    }
  }
  if (activeKeys.length === 0) return 0;

  // Build incident triangle corner lists ONLY for the interested fissure vertices.
  const fanOf: Map<number, number[]> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const v: number = indices[i]!;
    if (interested[v] !== 1) continue;
    let list = fanOf.get(v);
    if (list === undefined) {
      list = [];
      fanOf.set(v, list);
    }
    list.push(i);
  }

  const normCoord = (val: number): number => (val === 0 ? 0 : val);

  /** Whether vertex `a` and vertex `b` occupy exact Z-mirrored coordinates. */
  function isMirroredPos(a: number, b: number): boolean {
    const ax: number = normCoord(positions[3 * a]!);
    const ay: number = normCoord(positions[3 * a + 1]!);
    const az: number = normCoord(positions[3 * a + 2]!);
    const bx: number = normCoord(positions[3 * b]!);
    const by: number = normCoord(positions[3 * b + 1]!);
    const bz: number = normCoord(positions[3 * b + 2]!);
    return ax === bx && ay === by && az === normCoord(-bz);
  }

  /**
   * Whether every triangle `(v, a, b)` in `v`'s fan has a reflected oriented
   * triangle `(w, b', a')` in `w`'s fan at exact mirrored coordinates (and
   * matching existing `partners` wherever already known), with identical multiplicity.
   */
  function fansMirrorByPosition(v: number, w: number): boolean {
    const fv: number[] | undefined = fanOf.get(v);
    const fw: number[] | undefined = fanOf.get(w);
    if (fv === undefined || fw === undefined || fv.length === 0 || fv.length !== fw.length)
      return false;
    const n: number = fv.length;
    const used: Uint8Array = new Uint8Array(n);
    for (let i: number = 0; i < n; ++i) {
      const ci: number = fv[i]!;
      const modI: number = ci % 3;
      const a: number = indices[modI === 2 ? ci - 2 : ci + 1]!;
      const b: number = indices[modI === 0 ? ci + 2 : ci - 1]!;
      const pa: number = partners[a]!;
      const pb: number = partners[b]!;
      let matched: boolean = false;
      for (let j: number = 0; j < n; ++j) {
        if (used[j] === 1) continue;
        const cj: number = fw[j]!;
        const modJ: number = cj % 3;
        const aPrime: number = indices[modJ === 2 ? cj - 2 : cj + 1]!;
        const bPrime: number = indices[modJ === 0 ? cj + 2 : cj - 1]!;
        // Reflected orientation reverses `(v, a, b)` -> `(w, partner(b), partner(a))`.
        if (pb >= 0 && aPrime !== pb) continue;
        if (pa >= 0 && bPrime !== pa) continue;
        if (!isMirroredPos(b, aPrime) || !isMirroredPos(a, bPrime)) continue;
        used[j] = 1;
        matched = true;
        break;
      }
      if (!matched) return false;
    }
    return true;
  }

  const newlyPaired: number[] = [];

  for (const key of activeKeys) {
    const posList: number[] = posByKey.get(key)!;
    if (isMedianKey.has(key)) {
      // On `z = 0`, each distinct sheet (e.g. upper vs lower lip midline) must
      // uniquely mirror itself and match no other coincident vertex's fan.
      for (let i: number = 0; i < posList.length; ++i) {
        const v: number = posList[i]!;
        if (!fansMirrorByPosition(v, v)) continue;
        let unique: boolean = true;
        for (let j: number = 0; j < posList.length; ++j) {
          if (j === i) continue;
          if (fansMirrorByPosition(v, posList[j]!)) {
            unique = false;
            break;
          }
        }
        if (unique) {
          partners[v] = v;
          newlyPaired.push(v);
        }
      }
    } else {
      const negList: number[] = negByKey.get(key)!;
      for (let i: number = 0; i < posList.length; ++i) {
        const v: number = posList[i]!;
        let matchW: number = -1;
        let matchCount: number = 0;
        for (let j: number = 0; j < negList.length; ++j) {
          const w: number = negList[j]!;
          if (fansMirrorByPosition(v, w)) {
            matchW = w;
            ++matchCount;
            if (matchCount > 1) break;
          }
        }
        if (matchCount !== 1 || matchW < 0) continue;
        // Verify reverse uniqueness: `matchW` must match ONLY `v` in `posList`.
        let revCount: number = 0;
        for (let k: number = 0; k < posList.length; ++k) {
          if (fansMirrorByPosition(posList[k]!, matchW)) {
            ++revCount;
            if (revCount > 1) break;
          }
        }
        if (revCount === 1 && partners[v] === -1 && partners[matchW] === -1) {
          partners[v] = matchW;
          partners[matchW] = v;
          newlyPaired.push(v, matchW);
        }
      }
    }
  }

  if (newlyPaired.length === 0) return 0;

  // Strict vertex-ID post-verification fixed point: every triangle `(v, a, b)`
  // around every newly paired vertex must have exact reflected oriented vertex-ID
  // triangle `(partners[v], partners[b], partners[a])` with exact multiplicity.
  function fansMirrorByPartnerId(v: number, w: number): boolean {
    const fv: number[] | undefined = fanOf.get(v);
    const fw: number[] | undefined = fanOf.get(w);
    if (fv === undefined || fw === undefined || fv.length === 0 || fv.length !== fw.length)
      return false;
    const n: number = fv.length;
    const used: Uint8Array = new Uint8Array(n);
    for (let i: number = 0; i < n; ++i) {
      const ci: number = fv[i]!;
      const modI: number = ci % 3;
      const a: number = indices[modI === 2 ? ci - 2 : ci + 1]!;
      const b: number = indices[modI === 0 ? ci + 2 : ci - 1]!;
      const pa: number = partners[a]!;
      const pb: number = partners[b]!;
      if (pa < 0 || pb < 0) return false;
      let matched: boolean = false;
      for (let j: number = 0; j < n; ++j) {
        if (used[j] === 1) continue;
        const cj: number = fw[j]!;
        const modJ: number = cj % 3;
        const aPrime: number = indices[modJ === 2 ? cj - 2 : cj + 1]!;
        const bPrime: number = indices[modJ === 0 ? cj + 2 : cj - 1]!;
        if (aPrime === pb && bPrime === pa) {
          used[j] = 1;
          matched = true;
          break;
        }
      }
      if (!matched) return false;
    }
    return true;
  }

  let changed: boolean = true;
  while (changed) {
    changed = false;
    for (let i: number = 0; i < newlyPaired.length; ++i) {
      const v: number = newlyPaired[i]!;
      const w: number = partners[v]!;
      if (w < 0) continue;
      if (!fansMirrorByPartnerId(v, w)) {
        partners[v] = -1;
        partners[w] = -1;
        changed = true;
      }
    }
  }

  let pairedCount: number = 0;
  for (let i: number = 0; i < newlyPaired.length; ++i)
    if (partners[newlyPaired[i]!]! >= 0) ++pairedCount;
  return pairedCount;
}
