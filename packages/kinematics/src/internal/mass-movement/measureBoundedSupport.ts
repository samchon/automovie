import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { searchBoundedLoad } from "./searchBoundedLoad";

/**
 * Outline what contacts with limits bear on any planes.
 *
 * It begins with the farthest places in four directions and looks along the direction of
 * each side that it has, until none is passed by more than the tolerance. The region is
 * convex, so the outline lies inside it.
 *
 * @param tolerance How far a place may pass a side, metres.
 * @returns Nothing where a search ended without an answer.
 */
export function measureBoundedSupport(
  question: IBearingQuestion,
  tolerance: number,
): ILoadRegion | undefined {
  const { contacts, height, near } = question;
  const corners: readonly Vector[] = contacts.flatMap(
    (contact) => contact.corners,
  );
  const about: Vector = { ...V.mean(corners), y: height };
  const length: number = Math.max(...corners.map((corner) => V.distance(corner, about))) ||
    1;
  const reach = searchBoundedLoad(question, about, length, OPEN * length);

  const places: ILoadPlace[] = [];
  let ways: readonly (readonly [x: number, z: number, most: number])[] = [
    [1, 0, -Infinity],
    [0, 1, -Infinity],
    [-1, 0, -Infinity],
    [0, -1, -Infinity],
  ];
  for (;;) {
    const known: number = places.length;
    for (const [x, z, most] of ways) {
      const { type, place } = reach(x, z);
      if (type === "none") return { bears: false, sides: [], corners: [] };
      if (type === "stalled") return undefined;
      if (
        most === -Infinity ||
        x * place.x + z * place.z - most > Math.max(tolerance, near, ROUNDING * Math.abs(most))
      )
        places.push(place);
    }
    const region: ILoadRegion = boundLoadPlaces(places, near);
    if (places.length > known) {
      ways = region.sides.map(({ x, z, most }) => [x, z, most]);
      continue;
    }
    const shift = <Place extends { readonly x: number; readonly z: number }>(
      place: Place,
    ): Place => ({
      ...place,
      x: place.x + about.x,
      z: place.z + about.z,
    });
    return {
      bears: true, corners: region.corners.map(shift),
      sides: region.sides.filter(({ most }) => most < (1 - ROUNDING) * OPEN * length)
        .map(({ x, z, most }) => ({ x, z, most: most + x * about.x + z * about.z })),
    };
  }
}

/**
 * Distance beyond which the region counts as open, in sizes of the contacts. To bear a load
 * there they would have to push against each other with about as many times its force.
 */
const OPEN: number = 1e3;

/** Part of a distance by which the program may round it. */
const ROUNDING: number = 1e-6;
