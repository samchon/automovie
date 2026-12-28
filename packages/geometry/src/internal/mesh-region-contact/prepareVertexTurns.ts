import { FWN_ERROR } from "../fast-winding/FWN_ERROR";
import { FWN_STRIDE } from "../fast-winding/FWN_STRIDE";
import type { IFastWindingBvh } from "../fast-winding/IFastWindingBvh";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { prepareFastWindingNumber } from "../fast-winding/prepareFastWindingNumber";
import { refitFastWindingNodes } from "../fast-winding/refitFastWindingNodes";

/**
 * Prepare how often a closed surface goes round the place just outside each of its vertices,
 * for any pose of the surface.
 *
 * At the vertex itself the solid angles of its own faces are missing, and what is left adds
 * the share of the sphere that its material fills, between none and all. So the whole turns
 * below the winding number there are the answer. Where the quick reading comes nearer to a
 * whole number than its error, as at the tip of a needle, every triangle is read.
 *
 * The first pose that asks builds the tree, and each later one moves it. An answer belongs to
 * the pose that was opened last.
 *
 * @param triangles Three vertices per triangle of the closed surface.
 * @returns Opens a pose, and tells the turns of a vertex in it.
 */
export function prepareVertexTurns(
  triangles: ArrayLike<number>,
): (positions: ArrayLike<number>) => (v: number) => number {
  const count: number = triangles.length / 3;
  let tree: ((positions: ArrayLike<number>) => ReturnType<typeof prepareFastWindingNumber>) | undefined;
  return (positions: ArrayLike<number>): (v: number) => number => {
    const known: Map<number, number> = new Map();
    let wind: ReturnType<typeof prepareFastWindingNumber> | undefined;
    return (v: number): number => {
      let turns: number | undefined = known.get(v);
      if (turns !== undefined) return turns;
      if (wind === undefined) {
        if (tree === undefined) {
          const prepared = prepareTree(triangles, positions);
          tree = prepared.update;
          wind = prepared.wind;
        } else {
          wind = tree(positions);
        }
      }
      const [x, y, z]: [number, number, number] =
        [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
      const quick: number = wind(x, y, z);
      turns = Math.floor(
        Math.abs(quick - Math.round(quick)) > FWN_ERROR
          ? quick
          // The sum rounds once for each triangle.
          : wind(x, y, z, true) + count * Number.EPSILON,
      );
      known.set(v, turns);
      return turns;
    };
  };
}

/** Build the tree of the triangles in one pose, and tell the winding number in any. */
function prepareTree(
  triangles: ArrayLike<number>,
  first: ArrayLike<number>,
): {
  readonly wind: ReturnType<typeof prepareFastWindingNumber>;
  readonly update: (positions: ArrayLike<number>) => ReturnType<typeof prepareFastWindingNumber>;
} {
  const slotOf: Map<number, number> = new Map();
  const corners: Int32Array = Int32Array.from(triangles, (v: number): number => {
    const slot: number = slotOf.get(v) ?? slotOf.size;
    slotOf.set(v, slot);
    return slot;
  });
  const vertices: Int32Array = Int32Array.from(slotOf.keys());
  const places: Float64Array = new Float64Array(3 * vertices.length);
  for (let slot: number = 0; slot < vertices.length; ++slot) {
    const src: number = 3 * vertices[slot]!;
    const dst: number = 3 * slot;
    places[dst] = first[src]!;
    places[dst + 1] = first[src + 1]!;
    places[dst + 2] = first[src + 2]!;
  }
  const boxes: Float64Array = new Float64Array(2 * corners.length);
  for (let t: number = 0; t < corners.length / 3; ++t)
    for (let axis: number = 0; axis < 3; ++axis) {
      const a: number = places[3 * corners[3 * t]! + axis]!;
      const b: number = places[3 * corners[3 * t + 1]! + axis]!;
      const c: number = places[3 * corners[3 * t + 2]! + axis]!;
      boxes[6 * t + axis] = Math.min(a, b, c);
      boxes[6 * t + axis + 3] = Math.max(a, b, c);
    }
  const bvh: IFastWindingBvh = buildFastWindingBvh(corners.length / 3, boxes);
  const bounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
  const moments: Float64Array = new Float64Array(FWN_STRIDE * bvh.nodeCount);
  const leaf: Float64Array = new Float64Array(12 * bvh.maxLeafCount);
  const wind: ReturnType<typeof prepareFastWindingNumber> =
    prepareFastWindingNumber(bvh, corners, places, moments);
  refitFastWindingNodes(bvh, corners, places, bounds, moments, leaf);
  return {
    wind,
    update: (positions: ArrayLike<number>): ReturnType<typeof prepareFastWindingNumber> => {
      let changed: boolean = false;
      for (let slot: number = 0; slot < vertices.length; ++slot) {
        const src: number = 3 * vertices[slot]!;
        const dst: number = 3 * slot;
        const x: number = positions[src]!;
        const y: number = positions[src + 1]!;
        const z: number = positions[src + 2]!;
        if (
          !Object.is(places[dst], x) ||
          !Object.is(places[dst + 1], y) ||
          !Object.is(places[dst + 2], z)
        ) {
          places[dst] = x;
          places[dst + 1] = y;
          places[dst + 2] = z;
          changed = true;
        }
      }
      if (changed) refitFastWindingNodes(bvh, corners, places, bounds, moments, leaf);
      return wind;
    },
  };
}
