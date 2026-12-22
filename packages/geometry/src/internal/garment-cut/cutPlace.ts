import type { IAutoMovieGarmentCut, IAutoMovieGarmentTopology, IAutoMovieVector2 } from "@automovie/interface";

import { FILM_SITE } from "../film-tolerance/FILM_SITE";
import { planarCentroid } from "../planar-area/planarCentroid";
import { planarCross } from "../planar-intersection/planarCross";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { CUT_MEET } from "./CUT_MEET";
import { cutChain } from "./cutChain";
import { cutMiddle } from "./cutMiddle";

/**
 * Find the place of a drawn site on the sewn cloth, so that a reader needs no
 * search at an instant.
 *
 * The middle of a line on a mesh edge lies on two faces. The one to the line's
 * left is the site's cloth, such as the leaf beside a fold.
 */
export function cutPlace(
  { id, type, side, place }: IAutoMovieGarmentCut.ISite,
  { flat, panels, particles, indices, rims }: IAutoMovieGarmentTopology,
): IAutoMovieGarmentTopology.ISite {
  if (place.type === "opening") return { type: "mouth", id, particles: cutChain(id, place.opening, rims) };
  const surface: boolean = type === "surface";
  let point: IAutoMovieVector2;
  let along: IAutoMovieVector2 = { x: 0, y: 1 };
  if (surface) {
    const [x, y] = planarCentroid(place.points, "x", "y", 0);
    point = { x, y };
  } else ({ point, along } = cutMiddle(place.points));

  const found: { face: number; gap: number; weights: [number, number, number] }[] = [];
  const shares: Float64Array = new Float64Array(3);
  for (let face: number = 0; face < indices.length; face += 3) {
    if (panels[indices[face]!] !== place.panel) continue;
    const [a, b, c] = corners(face);
    const square: number = closestPointOnTriangle(
      point.x, point.y, 0, a.x, a.y, 0, b.x, b.y, 0, c.x, c.y, 0, shares);
    found.push({ face, gap: Math.sqrt(square), weights: [shares[0]!, shares[1]!, shares[2]!] });
  }
  const gap: number = Math.min(...found.map((row) => row.gap));
  const far: IAutoMovieVector2 = { x: point.x + along.x, y: point.y + along.y };
  /** How directly a face lies to the left of the line, or nothing without cloth there. */
  const lean = (face: number): number => {
    const ring: readonly IAutoMovieVector2[] = corners(face);
    if (!surface && Math.max(...ring.map((corner) => planarCross(point, far, corner))) <= CUT_MEET) return -Infinity;
    const x: number = (ring[0]!.x + ring[1]!.x + ring[2]!.x) / 3 - point.x;
    const y: number = (ring[0]!.y + ring[1]!.y + ring[2]!.y) / 3 - point.y;
    return (along.x * y - along.y * x) / Math.hypot(x, y);
  };
  let held: (typeof found)[number] | null = null;
  let most: number = -Infinity;
  // A point drawn on a curved run may lie off the sampled loop by the site tolerance.
  if (gap <= FILM_SITE) for (const row of found) {
    if (row.gap > gap + CUT_MEET) continue;
    const amount: number = lean(row.face);
    if (amount <= most) continue;
    most = amount;
    held = row;
  }
  if (!held) throw new RangeError(surface
    ? `The centre of site ${id} has no cloth`
    : `The middle of site ${id} has no cloth to its left`);
  const [a, b, c] = corners(held.face);
  const area: number = planarCross(a, b, c);
  return {
    type: "face", id, side, normal: surface ? "y" : "z", weights: held.weights,
    particles: [0, 1, 2].map((k) => particles[indices[held.face + k]!]!) as [number, number, number],
    along: [
      (along.x * (c.y - a.y) - along.y * (c.x - a.x)) / area,
      ((b.x - a.x) * along.y - (b.y - a.y) * along.x) / area,
    ],
  };

  function corners(face: number): [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2] {
    return [flat[indices[face]!]!, flat[indices[face + 1]!]!, flat[indices[face + 2]!]!];
  }
}
