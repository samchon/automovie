import type { IHumanFitBalanceBasePlanes } from "../IHumanFitBalanceBasePlanes";
import type {
  IHumanFitBalanceBaseThrough,
} from "../IHumanFitBalanceBaseThrough";
import type { IHumanFitFloorVector } from "../IHumanFitFloorVector";
import { inward } from "./inward";
import { mean } from "./mean";

/**
 * The half-planes whose intersection is a convex hull of floor points: a
 * polygon's edges, each with its inward normal; a segment's two sides, whose
 * intersection is its line, and an inward cap at each end; a point's four axis
 * half-planes, which meet only at it. No hull has none but an empty one, which
 * bears nothing.
 */
export function halfPlanes(
  corners: readonly IHumanFitFloorVector[],
): IHumanFitBalanceBasePlanes {
  if (corners.length === 0) return { anchors: [], normals: [], through: [] };
  const a: IHumanFitFloorVector = corners[0]!;
  const b: IHumanFitFloorVector = corners[corners.length - 1]!;
  const span: number = Math.hypot(b.x - a.x, b.z - a.z);
  if (corners.length === 1 || (corners.length === 2 && span === 0))
    return {
      anchors: [a, a, a, a],
      normals: [
        { x: 1, z: 0 },
        { x: -1, z: 0 },
        { x: 0, z: 1 },
        { x: 0, z: -1 },
      ],
      through: [0, 1, 2, 3].map(
        (): IHumanFitBalanceBaseThrough => ({ kind: "point", p: 0, q: 0 }),
      ),
    };
  if (corners.length === 2) {
    const d: IHumanFitFloorVector = {
      x: (b.x - a.x) / span,
      z: (b.z - a.z) / span,
    };
    return {
      anchors: [a, a, a, b],
      normals: [
        { x: -d.z, z: d.x },
        { x: d.z, z: -d.x },
        d,
        { x: -d.x, z: -d.z },
      ],
      through: [
        { kind: "side", p: 0, q: 1 },
        { kind: "side", p: 0, q: 1 },
        { kind: "cap", p: 0, q: 1 },
        { kind: "cap", p: 1, q: 0 },
      ],
    };
  }
  const middle: IHumanFitFloorVector = mean(corners);
  return {
    anchors: [...corners],
    normals: corners.map(
      (_: IHumanFitFloorVector, k: number): IHumanFitFloorVector =>
        inward(corners, k, middle),
    ),
    through: corners.map(
      (_: IHumanFitFloorVector, k: number): IHumanFitBalanceBaseThrough => ({
        kind: "side",
        p: k,
        q: (k + 1) % corners.length,
      }),
    ),
  };
}
