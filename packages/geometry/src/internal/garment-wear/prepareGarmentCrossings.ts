import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { fillFastWindingBounds } from "../fast-winding/fillFastWindingBounds";
import type { IFastWindingBvh } from "../fast-winding/IFastWindingBvh";
import type { IGarmentRing } from "./IGarmentRing";

/**
 * Prepare to find the faces of a surface that sections of a part can cross.
 *
 * The sections tilt with the line of the part, so no single height sorts the faces. A tree of
 * their boxes is asked by the plane of each section instead.
 *
 * @param places Where each point of the surface lies.
 * @param faces Three points of each face, for at least one face.
 * @returns A function that visits, for one section, the place in `faces` at which each face
 *   begins that may have a point on either side. The faces come in no stated order.
 */
export function prepareGarmentCrossings(
  places: readonly IAutoMovieVector3[],
  faces: readonly number[],
): (
  section: Pick<IGarmentRing.IFrame, "origin" | "along">,
  visit: (first: number) => void,
) => void {
  const count: number = faces.length / 3;
  const boxes: Float64Array = new Float64Array(6 * count);
  for (let i: number = 0; i < count; ++i) {
    const a: IAutoMovieVector3 = places[faces[3 * i]!]!;
    const b: IAutoMovieVector3 = places[faces[3 * i + 1]!]!;
    const c: IAutoMovieVector3 = places[faces[3 * i + 2]!]!;
    boxes[6 * i] = Math.min(a.x, b.x, c.x);
    boxes[6 * i + 1] = Math.min(a.y, b.y, c.y);
    boxes[6 * i + 2] = Math.min(a.z, b.z, c.z);
    boxes[6 * i + 3] = Math.max(a.x, b.x, c.x);
    boxes[6 * i + 4] = Math.max(a.y, b.y, c.y);
    boxes[6 * i + 5] = Math.max(a.z, b.z, c.z);
  }
  const tree: IFastWindingBvh = buildFastWindingBvh(count, boxes);
  const bounds: Float64Array = new Float64Array(6 * tree.nodeCount);
  fillFastWindingBounds(tree, boxes, bounds);

  return ({ origin, along }, visit) => {
    /**
     * Greatest or least height of a box over the section.
     *
     * It is computed in the steps of the height of a point. Each rounded step grows or falls
     * with each coordinate alone, so this bounds every height computed for a point in the box.
     */
    function height(values: Float64Array, box: number, greatest: boolean): number {
      const x: number = values[6 * box + (along.x >= 0 === greatest ? 3 : 0)]!;
      const y: number = values[6 * box + (along.y >= 0 === greatest ? 4 : 1)]!;
      const z: number = values[6 * box + (along.z >= 0 === greatest ? 5 : 2)]!;
      return (x - origin.x) * along.x + (y - origin.y) * along.y + (z - origin.z) * along.z;
    }
    function crosses(values: Float64Array, box: number): boolean {
      return height(values, box, false) < 0 && height(values, box, true) >= 0;
    }

    const open: number[] = [0];
    while (open.length > 0) {
      const node: number = open.pop()!;
      if (!crosses(bounds, node)) continue;
      const held: number = tree.count[node]!;
      if (held === 0) {
        open.push(tree.right[node]!, tree.left[node]!);
        continue;
      }
      const start: number = tree.start[node]!;
      for (let i: number = start; i < start + held; ++i) {
        const face: number = tree.order[i]!;
        if (crosses(boxes, face)) visit(3 * face);
      }
    }
  };
}
