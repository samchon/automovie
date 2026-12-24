import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { planarCentroid } from "../planar-area/planarCentroid";
import { planarCross } from "../planar-intersection/planarCross";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { cutChain } from "./cutChain";
import { cutHoles } from "./cutHoles";
import { cutMiddle } from "./cutMiddle";
import { cutNearest } from "./cutNearest";
import { cutTouch } from "./cutTouch";

/**
 * Find the place of a drawn site on the sewn cloth, so that a reader needs no
 * search at an instant.
 *
 * The middle of a line on a mesh edge lies on two faces. The one to the line's
 * left is the site's cloth, such as the leaf beside a fold.
 *
 * @param pieces The stitch lines from which the cloth was sewn.
 * @param near Metres within which two stations share one vertex.
 */
export function cutPlace(
  { id, type, side, place }: IAutoMovieGarmentCut.ISite,
  { flat, panels, particles, indices, rims }: IAutoMovieGarmentTopology,
  pieces: readonly IAutoMovieGarmentPanel[],
  near: number,
): IAutoMovieGarmentTopology.ISite {
  if (place.type === "opening")
    return { type: "mouth", id, particles: cutChain(id, place.opening, rims) };
  const surface: boolean = type === "surface";
  let point: IAutoMovieVector2;
  let along: IAutoMovieVector2 = { x: 0, y: 1 };
  if (surface) {
    const [x, y] = planarCentroid(place.points, "x", "y");
    point = { x, y };
  } else ({ point, along } = cutMiddle(place.points, near));

  const found: { face: number; gap: number; weights: [number, number, number] }[] = [];
  const shares: Float64Array = new Float64Array(3);
  for (let face: number = 0; face < indices.length; face += 3) {
    if (panels[indices[face]!] !== place.panel) continue;
    const [a, b, c] = corners(face);
    const square: number = closestPointOnTriangle(
      point.x,
      point.y,
      0,
      a.x,
      a.y,
      0,
      b.x,
      b.y,
      0,
      c.x,
      c.y,
      0,
      shares,
    );
    found.push({
      face,
      gap: Math.sqrt(square),
      weights: [shares[0]!, shares[1]!, shares[2]!],
    });
  }
  const gap: number = Math.min(...found.map((row) => row.gap));
  const far: IAutoMovieVector2 = { x: point.x + along.x, y: point.y + along.y };
  /** How directly a face lies to the left of the line, or nothing without cloth there. */
  const lean = (face: number): number => {
    const ring: readonly IAutoMovieVector2[] = corners(face);
    if (
      !surface &&
      Math.max(...ring.map((corner) => planarCross(point, far, corner))) <= 2 * near
    )
      return -Infinity;
    const x: number = (ring[0]!.x + ring[1]!.x + ring[2]!.x) / 3 - point.x;
    const y: number = (ring[0]!.y + ring[1]!.y + ring[2]!.y) / 3 - point.y;
    return (along.x * y - along.y * x) / Math.hypot(x, y);
  };
  const cloth = (): boolean => {
    const panel: IAutoMovieGarmentPanel = pieces.find(
      (piece) => piece.id === place.panel,
    )!;
    const inside = (ring: readonly IAutoMovieVector2[]): boolean => pointInPlanarRing(
      point,
      ring,
    );
    if (
      !inside(panel.edges.flatMap((edge) => edge.points.slice(1))) &&
      !cutTouch(panel, point, near)
    )
      return false;
    // A point on a leg of a dart lies on the cloth beside it.
    return cutHoles(panel).every((ring) => !inside(ring) ||
      cutNearest({ edges: [{ id: "", allowance: 0, points: [...ring, ring[0]!] }] }, point, near).gap <= 2 * near);
  };
  let held: (typeof found)[number] | null = null;
  let most: number = -Infinity;
  // The particles divide a curved run by their spacing, so a point on it can lie a
  // little beside the nearest face. Whether it is on cloth follows from the stitch lines.
  if (cloth()) for (const row of found) {
    if (row.gap > gap + 2 * near) continue;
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
    type: "face",
    id,
    side,
    normal: surface ? "y" : "z",
    weights: held.weights,
    particles: [0, 1, 2].map((k) => particles[indices[held.face + k]!]!) as [number, number, number],
    along: [
      (along.x * (c.y - a.y) - along.y * (c.x - a.x)) / area,
      ((b.x - a.x) * along.y - (b.y - a.y) * along.x) / area,
    ],
  };

  function corners(
    face: number,
  ): [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2] {
    return [
      flat[indices[face]!]!,
      flat[indices[face + 1]!]!,
      flat[indices[face + 2]!]!,
    ];
  }
}
