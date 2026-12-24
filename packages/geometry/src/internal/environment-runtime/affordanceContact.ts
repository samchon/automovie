import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Where a thing can rest on an affordance, in the affordance's frame: a face by
 * its corners, a line by its two ends or a point, and how far the contact stands
 * off it, such as a bar's radius.
 */
export function affordanceContact(
  site: IAutoMovieAffordance,
): { points: IAutoMovieVector3[]; lift: number } {
  const { extent, width, depth, length, radius } = site;
  if (extent)
    return { points: extent.map(({ x, z }) => ({ x, y: 0, z })), lift: 0 };
  if (width !== undefined && depth !== undefined) {
    // A seat's frame stands at its front edge, any other face's at its centre.
    const front: number = site.kind === "seat" ? 0 : depth / 2;
    const [x, back]: [number, number] = [width / 2, front - depth];
    return {
      points: [
        { x: -x, y: 0, z: back },
        { x, y: 0, z: back },
        { x, y: 0, z: front },
        { x: -x, y: 0, z: front },
      ],
      lift: 0,
    };
  }
  if (length !== undefined)
    return { points: [{ x: -length / 2, y: 0, z: 0 }, { x: length / 2, y: 0, z: 0 }], lift: radius ?? 0 };
  return { points: [{ x: 0, y: 0, z: 0 }], lift: 0 };
}
