import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { planarCentroid } from "../planar-area/planarCentroid";
import { planarCross } from "../planar-intersection/planarCross";
import { placeInRing } from "../planar-outline/placeInRing";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { cutBeside } from "./cutBeside";
import { cutChain } from "./cutChain";
import { cutGaps } from "./cutGaps";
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
  { id, type, side, place, stops }: IAutoMovieGarmentCut.ISite,
  topology: IAutoMovieGarmentTopology,
  pieces: readonly IAutoMovieGarmentPanel[],
  near: number,
  onStop?: (stop: IAutoMovieGarmentCut.ISiteStop, error: RangeError) => void,
): IAutoMovieGarmentTopology.ISite {
  if (place.type === "opening") {
    const particles: readonly number[] = cutChain(
      id,
      place.opening,
      topology.rims,
    );
    return {
      type: "mouth",
      id,
      particles,
      beside: cutBeside(particles, topology),
    };
  }
  const surface: boolean = type === "surface";
  const base: IAutoMovieGarmentTopology.IFacePlace = placeLine(
    id,
    surface,
    place,
    topology,
    pieces,
    near,
  );
  const placedStops: IAutoMovieGarmentTopology.IFaceStop[] = [];
  for (const stop of stops ?? []) {
    try {
      placedStops.push({
        closure: stop.closure,
        ...placeLine(`${id} stop ${stop.closure}`, false, stop.place, topology, pieces, near),
      });
    } catch (error) {
      if (!(error instanceof RangeError) || !onStop) throw error;
      onStop(stop, error);
    }
  }
  return {
    type: "face",
    id,
    side,
    normal: surface ? "y" : "z",
    ...base,
    ...(placedStops.length > 0 && { stops: placedStops }),
  };
}

/** Find one line's or surface's face and flat direction on the sewn cloth. */
function placeLine(
  id: string,
  surface: boolean,
  place: IAutoMovieGarmentCut.ISiteStop["place"],
  { flat, panels, particles, indices }: IAutoMovieGarmentTopology,
  pieces: readonly IAutoMovieGarmentPanel[],
  near: number,
): IAutoMovieGarmentTopology.IFacePlace {
  let point: IAutoMovieVector2;
  let along: IAutoMovieVector2 = { x: 0, y: 1 };
  if (place.type === "mark") ({ point, along } = place);
  else if (surface) {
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
  const gap: number = found.reduce(
    (least, row) => Math.min(least, row.gap),
    Infinity,
  );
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
    return (along.x * y - along.y * x) / hypotBinary64(x, y);
  };
  const cloth = (): boolean => {
    const panel: IAutoMovieGarmentPanel = pieces.find(
      (piece) => piece.id === place.panel,
    )!;
    if (
      placeInRing(point, panel.edges.flatMap((edge) => edge.points.slice(1))) < 0 &&
      !cutTouch(panel, point, near)
    )
      return false;
    // A point on a leg of a dart or on a lip lies on the cloth beside it.
    return [...cutHoles(panel), ...cutGaps(panel)].every((ring) => placeInRing(point, ring) <= 0 ||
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
  const area: number = measureDoubledPlanarArea([a, b, c]);
  return {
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
