import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftGapSkin } from "./ILoftGapSkin";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { blendLoftReadings } from "./blendLoftReadings";
import { cutLoftReading } from "./cutLoftReading";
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
): ILoftComposition.IReading | null {
  const windSlot: Float64Array | undefined =
    windingEvidence !== undefined ? new Float64Array(3) : undefined;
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
    // A box rejection (-2) has no winding. A triangle miss (-1) can
    // still establish a winding, including on an inside retry.
    if (windSlot !== undefined) {
      windSlot[1] = -2;
      windSlot[2] = 0;
    }
    // The solid's box test includes the rise of the surface above its triangles.
    const reading: ILoftSolidReading | null = readLoftSolid(
      tree,
      px,
      py,
      pz,
      limit,
      windSlot,
      skipDeepInside,
      scratch,
    );
    if (
      windingEvidence !== undefined && windSlot !== undefined &&
      windSlot[1]! >= -1 && Number.isInteger(windSlot[0])
    ) {
      windingEvidence.set(tree, {
        solid: tree.solid,
        root: tree.root,
        middle: tree.middle,
        leaves: tree.leaves,
        reach: tree.reach,
        x: px,
        y: py,
        z: pz,
        turns: windSlot[0]!,
        nearest: windSlot[1]!,
        clear: windSlot[2]!,
      });
    }
    if (!reading || reading.distance >= limit) return null;
    if (frame !== null)
      reading.normal = turnLoftFrame(frame, ...reading.normal);
    return {
      distance: reading.distance,
      hold: readShare(tree.holds, reading, 1),
      fold: readShare(tree.folds, reading, 0),
      parts: [{ part: tree, weight: 1, reading }],
    };
  }
  const { radius, children } = tree;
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
      result = blendLoftReadings(result, other, radius, true, whole, skin, measureLoftGap(joined!, skin, true, nearest));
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
    );
    if (cut) result = cutLoftReading(result, cut, radius);
  }
  return result;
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
