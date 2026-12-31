import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftGapSkin } from "./ILoftGapSkin";
import type { ILoftSolidReadCache } from "./ILoftSolidReadCache";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { assertLoftBlendDetail } from "./assertLoftBlendDetail";
import { blendLoftReadings } from "./blendLoftReadings";
import { cutLoftReading } from "./cutLoftReading";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { measureLoftGap } from "./measureLoftGap";
import { measureLoftRoom } from "./measureLoftRoom";
import { prepareLoftGapSkin } from "./prepareLoftGapSkin";
import { readLoftSolid } from "./readLoftSolid";
import { turnLoftFrame } from "./turnLoftFrame";

/**
 * Read the signed distance of a composition at a point. Null means that the
 * point is outside by at least the limit (or strictly deeper inside than the
 * limit for a single part when `skipDeepInside` is set).
 */
export function readLoftComposition(
  tree: ILoftComposition,
  x: number,
  y: number,
  z: number,
  limit: number = Infinity,
  windingEvidence?: Map<ILoftComposition.IPart, ILoftWindingEvidence>,
  skipDeepInside: boolean = false,
  scratch?: Parameters<typeof readLoftSolid>[7],
  pointCache?: ILoftSolidReadCache,
): ILoftComposition.IReading | null {
  if (pointCache?.groups)
    for (const group of pointCache.groups.values()) group.count = 0;
  const windSlot: Float64Array | undefined =
    windingEvidence !== undefined || (pointCache !== undefined && !pointCache.groups)
      ? (pointCache?.windSlot ?? new Float64Array(3))
      : undefined;
  const activeCache: ILoftSolidReadCache | undefined =
    pointCache !== undefined
      ? pointCache
      : tree.type !== "part"
        ? {
            count: 0,
            solids: [],
            frames: [],
            limits: [],
            readings: [],
            turns: [],
            nearests: [],
            clears: [],
          }
        : undefined;
  return readNode(
    tree,
    x,
    y,
    z,
    limit,
    windingEvidence,
    windSlot,
    scratch,
    skipDeepInside,
    activeCache,
  );
}

function readNode(
  tree: ILoftComposition,
  x: number,
  y: number,
  z: number,
  limit: number,
  windingEvidence: Map<ILoftComposition.IPart, ILoftWindingEvidence> | undefined,
  windSlot: Float64Array | undefined,
  scratch: Parameters<typeof readLoftSolid>[7],
  skipDeepInside: boolean,
  pointCache: ILoftSolidReadCache | undefined,
): ILoftComposition.IReading | null {
  if (tree.type === "part") {
    let px: number = x;
    let py: number = y;
    let pz: number = z;
    const frame = tree.frame;
    if (frame !== null) {
      const { axes: [p, q, r], origin } = frame;
      const a: number = x - origin[0];
      const b: number = y - origin[1];
      const c: number = z - origin[2];
      px = p[0] * a + p[1] * b + p[2] * c;
      py = q[0] * a + q[1] * b + q[2] * c;
      pz = r[0] * a + r[1] * b + r[2] * c;
    }
    // Call-local dedup at the exact same `(x, y, z)`: when a placed solid `(solid, frame)`
    // appears multiple times in one composition (e.g. `ear` in both `union(head, ear)` and
    // `difference(0, earHollow, ear)`), reuse its exact solid reading while still applying
    // this occurrence's own `holds` and `folds`.
    let cacheIndex: number = -1;
    let cachedSolid: ILoftComposition.IPart["solid"] | undefined;
    const group = pointCache?.groups?.get(tree.solid);
    const store = pointCache?.groups && !group ? undefined : pointCache;
    if (store !== undefined && tree.root !== null && !skipDeepInside) {
      cachedSolid = tree.solid;
      const { solids, frames, limits, readings, turns, nearests, clears } = store;
      const start: number = group?.start ?? 0;
      const end: number = start + (group ?? store).count;
      for (let i: number = start; i < end; ++i) {
        if ((group || solids[i] === cachedSolid) && isSameLoftFrame(frames[i]!, frame)) {
          cacheIndex = i;
          const cached: ILoftSolidReading | null = readings[i]!;
          if (cached !== null) {
            if (
              windingEvidence !== undefined &&
              nearests[i]! >= -1 &&
              Number.isInteger(turns[i])
            ) {
              windingEvidence.set(tree, {
                solid: cachedSolid,
                root: tree.root,
                middle: tree.middle,
                leaves: tree.leaves,
                reach: tree.reach,
                x: px,
                y: py,
                z: pz,
                turns: turns[i]!,
                nearest: nearests[i]!,
                clear: clears[i]!,
              });
            }
            if (cached.distance >= limit) return null;
            return {
              distance: cached.distance,
              hold: readShare(tree.holds, cached, 1),
              fold: readShare(tree.folds, cached, 0),
              parts: [{ part: tree, weight: 1, reading: cached }],
            };
          }
          if (limit <= limits[i]!) {
            if (
              windingEvidence !== undefined &&
              nearests[i]! >= -1 &&
              Number.isInteger(turns[i])
            ) {
              windingEvidence.set(tree, {
                solid: cachedSolid,
                root: tree.root,
                middle: tree.middle,
                leaves: tree.leaves,
                reach: tree.reach,
                x: px,
                y: py,
                z: pz,
                turns: turns[i]!,
                nearest: nearests[i]!,
                clear: clears[i]!,
              });
            }
            return null;
          }
          break;
        }
      }
    }
    // A box rejection (-2) has no winding. A triangle miss (-1) can
    // still establish a winding, including on an inside retry.
    if (windSlot !== undefined) {
      windSlot[1] = -2;
      windSlot[2] = 0;
    }
    // A strict excess in a single rounded difference proves an exterior
    // miss by monotonicity. Leave equality and the full box test to the search.
    const missed: boolean = pointCache?.groups !== undefined && limit < Infinity &&
      tree.root !== null && outside(tree.solid, px, py, pz, limit);
    const reading: ILoftSolidReading | null = missed ? null : readLoftSolid(
      tree,
      px,
      py,
      pz,
      limit,
      windSlot,
      skipDeepInside,
      scratch,
    );
    // Snapshot winding scalars before any further getter reads (`tree.solid`) so nested calls cannot overwrite them.
    const wTurns: number = windSlot !== undefined ? windSlot[0]! : 0;
    const wNearest: number = windSlot !== undefined ? windSlot[1]! : -2;
    const wClear: number = windSlot !== undefined ? windSlot[2]! : 0;
    if (
      windingEvidence !== undefined && windSlot !== undefined &&
      wNearest >= -1 && Number.isInteger(wTurns)
    ) {
      windingEvidence.set(tree, {
        solid: cachedSolid ?? tree.solid,
        root: tree.root,
        middle: tree.middle,
        leaves: tree.leaves,
        reach: tree.reach,
        x: px,
        y: py,
        z: pz,
        turns: wTurns,
        nearest: wNearest,
        clear: wClear,
      });
    }
    const within: boolean = reading !== null && reading.distance < limit;
    if (within && frame !== null) {
      reading!.normal = turnLoftFrame(frame, ...reading!.normal);
    }
    if (store !== undefined && tree.root !== null && !skipDeepInside) {
      const slot: number = cacheIndex >= 0 ? cacheIndex : group ? group.start + group.count++ : store.count++;
      if (!group) store.solids[slot] = cachedSolid!;
      store.frames[slot] = frame;
      store.limits[slot] = limit;
      store.readings[slot] = within ? reading : null;
      if (windSlot) {
        store.turns[slot] = wTurns;
        store.nearests[slot] = wNearest;
        store.clears[slot] = wClear;
      }
    }
    if (!within) return null;
    return {
      distance: reading!.distance,
      hold: readShare(tree.holds, reading!, 1),
      fold: readShare(tree.folds, reading!, 0),
      parts: [{ part: tree, weight: 1, reading: reading! }],
    };
  }
  const { radius, detail, children } = tree;
  assertLoftBlendDetail(detail);
  // Skins that face each other matter as long as the distances to both add up to less.
  const room: number = measureLoftRoom(tree);
  if (tree.type === "union") {
    let result: ILoftComposition.IReading | null = null;
    let joined: ILoftGapSkin[] | null = null;
    /** What the children make together so far. */
    let whole: ILoftGapSkin | null = null;
    let nearest: number = Infinity;
    for (let i: number = 0; i < children.length; ++i) {
      const child: ILoftComposition = children[i]!;
      // Deep inside one child, another still matters where it is nearly as deep.
      const reach: number = result
        ? Math.max(
            Math.max(result.distance, 0) + radius,
            room - Math.abs(result.distance),
          )
        : Math.max(Math.max(limit, 0) + radius, room);
      const other: ILoftComposition.IReading | null = readNode(
        child,
        x,
        y,
        z,
        reach,
        windingEvidence,
        windSlot,
        scratch,
        false,
        pointCache,
      );
      if (!other) continue;
      nearest = Math.min(nearest, other.distance);
      // The only child that reaches the point is compared with none.
      if (!result) {
        result = other;
        continue;
      }
      if (!whole) {
        whole = prepareLoftGapSkin(result);
        joined = [whole];
      }
      const skin: ILoftGapSkin = prepareLoftGapSkin(other);
      result = blendLoftReadings(
        result,
        other,
        radius,
        true,
        whole,
        skin,
        measureLoftGap(joined!, skin, true, nearest, detail),
        detail,
      );
      if (i + 1 === children.length) return result;
      if (result !== whole.reading)
        whole = result === other ? skin : { reading: result, cell: Math.min(whole.cell, skin.cell), slope: null };
      joined!.push(skin);
    }
    return result;
  }
  let result: ILoftComposition.IReading | null = readNode(
    children[0]!,
    x,
    y,
    z,
    limit,
    windingEvidence,
    windSlot,
    scratch,
    false,
    pointCache,
  );
  for (let i: number = 1; i < children.length; ++i) {
    if (!result) return null;
    const reach: number = Math.max(
      radius - result.distance,
      room - Math.abs(result.distance),
    );
    if (reach <= 0) continue;
    const cut: ILoftComposition.IReading | null = readNode(
      children[i]!,
      x,
      y,
      z,
      reach,
      windingEvidence,
      windSlot,
      scratch,
      false,
      pointCache,
    );
    if (cut) result = cutLoftReading(result, cut, radius, detail);
  }
  return result;
}

/** Include the full rise over the triangles, as in the nearest search. */
function outside(
  { bounds, rise }: ILoftComposition.IPart["solid"],
  x: number, y: number, z: number, limit: number,
): boolean {
  const reach: number = Math.max(0, limit) + rise;
  return reach > 0 && (
    bounds[0]! - x > reach || x - bounds[3]! > reach ||
    bounds[1]! - y > reach || y - bounds[4]! > reach ||
    bounds[2]! - z > reach || z - bounds[5]! > reach
  );
}

/** Value of a skin at the closest place, or the other one if the skin has none. */
function readShare(
  values: Float64Array | undefined,
  { vertices, shares }: ILoftSolidReading,
  without: number,
): number {
  if (values === undefined) return without;
  return (
    shares[0] * values[vertices[0]]! +
    shares[1] * values[vertices[1]]! +
    shares[2] * values[vertices[2]]!
  );
}
