import { additiveImpact } from "./additiveImpact";

/**
 * Lower a layer's excess shares until its elements part on the way out from
 * the skin, where facing skin walls stand closer than their two offsets.
 *
 * Vertex v moves straight from its anchor through its floor `start` to
 * `start + scale * excess`. Each point-triangle and edge-edge pair that shares
 * no vertex is tested along those paths with additive CCD. A pair in contact
 * offers its four vertices the share halfway between their floors and the
 * contact, or the floor when the contact comes first: there the floors
 * nearly meet or already cross, and the coverage check reports what remains.
 * Each vertex takes the lowest share offered in a round, so both walls of a
 * crease fall together whatever the pair order. Paths begin on the skin, so a
 * crossing this cannot see was in the skin already. `settle` restores any
 * other bound after shares fall, and rounds repeat over pairs with a lowered
 * vertex until none falls.
 *
 * Triangle pairs come from a spatial hash of their swept boxes (Teschner et
 * al. 2003, "Optimized Spatial Hashing for Collision Detection of Deformable
 * Objects", VMV), with cells as wide as the mean box. Shares only fall, so
 * later boxes stay inside the hashed ones. Additive CCD bounds how fast two
 * moving point sets can close by each set's largest displacement less a
 * common one, here the mean of both triangles' corners. Triangles without a
 * shared vertex whose anchors stand apart by more than that bound over 0.9,
 * along an axis or the line through their centroids, cannot bring any of
 * their elements within a tenth of their starting distance, so those
 * elements are not tested. `next` holds one share per vertex.
 */
export function separateUnderwear(
  anchors: ArrayLike<number>,
  start: Float64Array,
  excess: Float64Array,
  scale: Float64Array,
  next: Float64Array,
  indices: ArrayLike<number>,
  owners: Uint8Array,
  settle: (moved: Uint8Array) => void,
): void {
  const count: number = scale.length;
  const faces: number = indices.length / 3;
  const x: Float64Array = new Float64Array(12);
  const dx: Float64Array = new Float64Array(12);
  // Path ends, and each triangle's swept box as minimum XYZ then maximum XYZ.
  const ends: Float64Array = new Float64Array(3 * count);
  const boxes: Float64Array = new Float64Array(6 * faces);
  const moved: Uint8Array = new Uint8Array(count).fill(1);
  const active: Uint8Array = new Uint8Array(faces);
  // A stationary vertex keeps its endpoint. Only incident boxes change;
  // stationary faces remain in the hash for the active faces to query.
  function sweep(): void {
    for (let v: number = 0; v < count; ++v) {
      if (!moved[v]) continue;
      for (let i: number = 3 *
        v; i < 3 * v + 3; ++i)
        ends[i] = start[i]! + scale[v]! * excess[i]!;
    }
    for (let f: number = 0; f < faces; ++f) {
      active[f] =
        moved[indices[3 *
        f]!]! | moved[indices[3 * f +
        1]!]! | moved[indices[3 * f +
        2]!]!;
      if (!active[f]) continue;
      for (let k: number = 0; k < 3; ++k) {
        let low: number = Infinity;
        let high: number = -Infinity;
        for (let c: number = 3 * f; c < 3 * f + 3; ++c) {
          const i: number = 3 * indices[c]! + k;
          low = Math.min(low, anchors[i]!, ends[i]!);
          high = Math.max(high, anchors[i]!, ends[i]!);
        }
        boxes[6 * f + k] = low;
        boxes[6 * f + k + 3] = high;
      }
    }
  }
  function apart(f: number, g: number): boolean {
    for (let k: number = 0; k < 3; ++k)
      if (
        boxes[6 * f +
        k]! > boxes[6 * g +
        k +
        3]! ||
        boxes[6 * g +
        k]! > boxes[6 * f +
        k +
        3]!
      )
        return true;
    return false;
  }
  // Anchors then displacements of the corners of f and then g, and per axis
  // the centroid of g less that of f, times three, then the mean displacement.
  const six: Float64Array = new Float64Array(36);
  const axis: Float64Array = new Float64Array(6);
  // Whether the closing bound keeps every element pair of f and g beyond a
  // tenth of its starting distance: the separation of their anchor boxes, or
  // along the line through their centroids, against the largest displacement
  // of each triangle less their mean.
  function steady(f: number, g: number): boolean {
    for (let k: number = 0; k < 6; ++k) {
      const i: number = 3 * indices[k < 3 ? 3 * f + k : 3 * g + k - 3]!;
      for (let j: number = 0; j < 3; ++j) {
        six[3 * k + j] = anchors[i + j]!;
        six[18 + 3 * k + j] = ends[i + j]! - anchors[i + j]!;
      }
    }
    let gap: number = 0;
    for (let j: number = 0; j < 3; ++j) {
      let low: number = Infinity;
      let high: number = -Infinity;
      let other: number = Infinity;
      let top: number = -Infinity;
      let line: number = 0;
      let mean: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        low = Math.min(low, six[3 * k + j]!);
        high = Math.max(high, six[3 * k + j]!);
        other = Math.min(other, six[9 + 3 * k + j]!);
        top = Math.max(top, six[9 + 3 * k + j]!);
        line += six[9 + 3 * k + j]! - six[3 * k + j]!;
        mean += (six[18 + 3 * k + j]! + six[27 + 3 * k + j]!) / 6;
      }
      gap = Math.max(gap, low - top, other - high);
      axis[j] = line;
      axis[3 + j] = mean;
    }
    const length: number = Math.sqrt(
      axis[0]! ** 2 + axis[1]! ** 2 + axis[2]! ** 2,
    );
    let near: number = -Infinity;
    let far: number = Infinity;
    let first: number = 0;
    let second: number = 0;
    for (let k: number = 0; k < 6; ++k) {
      const along: number = six[3 *
        k]! * axis[0]! + six[3 * k +
        1]! * axis[1]! +
        six[3 * k + 2]! * axis[2]!;
      const square: number = (six[18 + 3 * k]! - axis[3]!) ** 2 +
        (six[19 + 3 * k]! - axis[4]!) ** 2 + (six[20 + 3 * k]! - axis[5]!) ** 2;
      if (k < 3) {
        near = Math.max(near, along);
        first = Math.max(first, square);
      } else {
        far = Math.min(far, along);
        second = Math.max(second, square);
      }
    }
    if (length > 0) gap = Math.max(gap, (far - near) / length);
    return 0.9 * gap > Math.sqrt(first) + Math.sqrt(second);
  }

  sweep();
  let total: number = 0;
  for (let f: number = 0; f < faces; ++f)
    total += Math.max(boxes[6 * f + 3]! - boxes[6 * f]!, boxes[6 * f + 4]! - boxes[6 * f + 1]!,
      boxes[6 * f + 5]! - boxes[6 * f + 2]!);
  if (total === 0) return;
  let cell: number = total / faces;
  let entries: number = 0;
  for (let f: number = 0; f < faces; ++f) {
    let size: number = 1;
    for (let k: number = 0; k < 3; ++k) {
      const low: number = Math.floor(boxes[6 * f + k]! / cell);
      const high: number = Math.floor(boxes[6 * f + k + 3]! / cell);
      if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high)) {
        size = Infinity;
        break;
      }
      size *= high - low + 1;
    }
    entries += size;
    // Cell counters must advance by one and bucket offsets must fit Int32.
    // An infinite cell maps every finite coordinate to signed zero. This
    // files each face once and queries all pairs with the same box and CCD
    // checks, even after a share changes. Safe initial ranges contain every
    // later range because lowering a share only shortens the path.
    if (entries > 0x7fffffff) {
      cell = Infinity;
      entries = faces;
      break;
    }
  }
  let buckets: number = 1;
  while (buckets < entries) buckets *= 2;
  const mask: number = buckets - 1;
  function bucket(i: number, j: number, k: number): number {
    return (Math.imul(i, 73856093) ^
      Math.imul(j, 19349663) ^
      Math.imul(k, 83492791)) &
      mask;
  }
  // Bucket h lists members[head[h]] up to members[head[h + 1]], with each
  // triangle filed under every cell its box meets.
  const head: Int32Array = new Int32Array(buckets + 1);
  const members: Int32Array = new Int32Array(entries);
  function cells(f: number, filing: boolean): void {
    const i1: number = Math.floor(boxes[6 * f + 3]! / cell);
    const j1: number = Math.floor(boxes[6 * f + 4]! / cell);
    const k1: number = Math.floor(boxes[6 * f + 5]! / cell);
    for (let i: number = Math.floor(boxes[6 * f]! / cell); i <= i1; ++i)
      for (let j: number = Math.floor(boxes[6 * f + 1]! / cell); j <= j1; ++j)
        for (let k: number = Math.floor(boxes[6 * f + 2]! / cell); k <= k1; ++k)
          if (filing) members[--head[bucket(i, j, k)]!] = f;
          else ++head[bucket(i, j, k)]!;
  }
  for (let f: number = 0; f < faces; ++f) cells(f, false);
  for (let h: number = 1; h <= buckets; ++h) head[h]! += head[h - 1]!;
  for (let f: number = 0; f < faces; ++f) cells(f, true);
  function adjacent(f: number, g: number): boolean {
    for (let k: number = 3 * f; k < 3 * f + 3; ++k)
      for (let l: number = 3 *
        g; l < 3 * g + 3; ++l)
        if (
        indices[k] ===
        indices[l]
      )
        return true;
    return false;
  }

  // The last query that met each triangle.
  const stamps: Int32Array = new Int32Array(faces).fill(-1);
  // Path of vertex v into slot s of x and dx.
  function load(v: number, s: number): void {
    for (let k: number = 0; k < 3; ++k) {
      x[3 * s + k] = anchors[3 * v + k]!;
      dx[3 * s + k] = ends[3 * v + k]! - anchors[3 * v + k]!;
    }
  }
  // Offer vertex v the share halfway from its floor to where it stood at
  // time t.
  function lower(v: number, t: number): void {
    const s: number = scale[v]!;
    let floor: number = 0;
    let extra: number = 0;
    for (let k: number = 3 * v; k < 3 * v + 3; ++k) {
      floor += (start[k]! - anchors[k]!) ** 2;
      extra += excess[k]! ** 2;
    }
    if (!(s > 0 && extra > 0)) return;
    // In units of the excess, the anchor lies r before the floor, and the
    // path reaches t (r + s) - r beyond it by time t.
    const r: number = Math.sqrt(floor / extra);
    next[v] = Math.min(next[v]!, Math.max(0, (t * s - (1 - t) * r) / 2));
  }
  // Point p against triangle q, r, s, or edge p, q against edge r, s.
  function meet(
    p: number,
    q: number,
    r: number,
    s: number,
    edges: boolean,
  ): void {
    if (!(moved[p]! | moved[q]! | moved[r]! | moved[s]!)) return;
    for (let k: number = 0; k < 3; ++k) {
      const a: number = 3 * p + k;
      const b: number = 3 * q + k;
      const c: number = 3 * r + k;
      const d: number = 3 * s + k;
      const low: number = Math.min(anchors[b]!, ends[b]!);
      const high: number = Math.max(anchors[b]!, ends[b]!);
      let first: number = Math.min(anchors[a]!, ends[a]!);
      let last: number = Math.max(anchors[a]!, ends[a]!);
      let other: number = Math.min(
        anchors[c]!,
        ends[c]!,
        anchors[d]!,
        ends[d]!,
      );
      let top: number = Math.max(anchors[c]!, ends[c]!, anchors[d]!, ends[d]!);
      if (edges) {
        first = Math.min(first, low);
        last = Math.max(last, high);
      } else {
        other = Math.min(other, low);
        top = Math.max(top, high);
      }
      if (first > top || other > last) return;
    }
    load(p, 0);
    load(q, 1);
    load(r, 2);
    load(s, 3);
    const t: number = additiveImpact(x, dx, edges);
    if (!(t <= 1)) return;
    lower(p, t);
    lower(q, t);
    lower(r, t);
    lower(s, t);
  }
  // Owned corners of triangle a against triangle b.
  function points(a: number, b: number): void {
    const u: number = indices[3 * b]!;
    const v: number = indices[3 * b + 1]!;
    const w: number = indices[3 * b + 2]!;
    for (let k: number = 0; k < 3; ++k) {
      const p: number = indices[3 * a + k]!;
      if (owners[a]! & 1 << k && p !== u && p !== v && p !== w)
        meet(p, u, v, w, false);
    }
  }
  function pair(f: number, g: number): void {
    points(f, g);
    points(g, f);
    for (let k: number = 0; k < 3; ++k) {
      if (!(owners[f]! & 8 << k)) continue;
      const p: number = indices[3 * f + k]!;
      const q: number = indices[3 * f + (k + 1) % 3]!;
      for (let l: number = 0; l < 3; ++l) {
        if (!(owners[g]! & 8 << l)) continue;
        const r: number = indices[3 * g + l]!;
        const s: number = indices[3 * g + (l + 1) % 3]!;
        if (p !== r && p !== s && q !== r && q !== s) meet(p, q, r, s, true);
      }
    }
  }

  // Each active triangle meets the triangles filed in the cells its box
  // meets, once each; a pair of active triangles is taken by the first.
  function query(f: number, initial: boolean): void {
    const i1: number = Math.floor(boxes[6 * f + 3]! / cell);
    const j1: number = Math.floor(boxes[6 * f + 4]! / cell);
    const k1: number = Math.floor(boxes[6 * f + 5]! / cell);
    for (let i: number = Math.floor(boxes[6 * f]! / cell); i <= i1; ++i)
      for (let j: number = Math.floor(boxes[6 * f + 1]! / cell); j <= j1; ++j)
        for (let k: number = Math.floor(boxes[6 * f + 2]! / cell); k <= k1; ++k) {
          const h: number = bucket(i, j, k);
          for (let m: number = head[h]!; m < head[h + 1]!; ++m) {
            const g: number = members[m]!;
            // Filing decrements the bucket cursor in increasing face order.
            // Initially every face queries, so the descending suffix has
            // already met f. Later a lower stationary face cannot query f.
            if (initial && g <= f) break;
            if (g === f || stamps[g] === f) continue;
            stamps[g] = f;
            if (g < f && active[g] || apart(f, g)) continue;
            if (adjacent(f, g) || !steady(f, g)) pair(f, g);
          }
        }
  }
  for (let initial: boolean = true;; initial = false) {
    next.set(scale);
    stamps.fill(-1);
    for (let f: number = 0; f < faces; ++f) if (active[f]) query(f, initial);
    let fell: boolean = false;
    moved.fill(0);
    for (let v: number = 0; v < count; ++v)
      if (next[v]! < scale[v]!) {
        scale[v] = next[v]!;
        moved[v] = 1;
        fell = true;
      }
    if (!fell) return;
    settle(moved);
    sweep();
  }
}
