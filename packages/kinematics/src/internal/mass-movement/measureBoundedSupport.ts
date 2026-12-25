import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { findBoundedFeasiblePlace } from "./findBoundedFeasiblePlace";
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
  witnesses: boolean = true,
  prepareSearch: IBoundedSupportSolver["search"] = searchBoundedLoad,
): ILoadRegion | undefined {
  const { contacts, height, near } = question;
  const corners: readonly Vector[] = contacts.flatMap(
    (contact) => contact.corners,
  );
  const initialAbout: Vector = { ...V.mean(corners), y: height };
  const initialLength: number =
    Math.max(...corners.map((corner) => V.distance(corner, initialAbout))) || 1;

  const outlineFrom = (
    about: Vector,
    length: number,
    allowRecenter: boolean,
  ): ILoadRegion | undefined => {
    const search = prepareSearch(
      question,
      about,
      length,
      OPEN * length,
      witnesses,
    );
    // Exact-direction lookup preserving `Object.is` semantics including signed zero (-0 vs +0).
    const searched: Map<string, ReturnType<typeof search>> = new Map();
    const reach = (x: number, z: number): ReturnType<typeof search> => {
      const key: string = `${Object.is(x, -0) ? "-0" : String(x)},${Object.is(z, -0) ? "-0" : String(z)}`;
      const prior: ReturnType<typeof search> | undefined = searched.get(key);
      if (prior !== undefined) return prior;
      const found = search(x, z);
      searched.set(key, found);
      return found;
    };

    const places: ILoadPlace[] = [];
    let ways: readonly (readonly [x: number, z: number, most: number])[] = [
      [1, 0, -Infinity],
      [0, 1, -Infinity],
      [-1, 0, -Infinity],
      [0, -1, -Infinity],
    ];
    let region: ILoadRegion = { bears: false, sides: [], corners: [] };
    for (let round: number = 0; round < MAX_ROUNDS; ++round) {
      const known: number = places.length;
      for (const [x, z, most] of ways) {
        const { type, place } = reach(x, z);
        if (type === "none") {
          if (!allowRecenter) return undefined;
          // Verify global emptiness without artificial `±OPEN` bounds before reporting `bears: false`.
          const unboxed = findBoundedFeasiblePlace(question, about, length);
          if (unboxed.type === "empty")
            return { bears: false, sides: [], corners: [] };
          if (unboxed.type === "stalled") return undefined;
          const recentered: Vector = {
            x: about.x + unboxed.x,
            y: height,
            z: about.z + unboxed.z,
          };
          const recenteredLength: number =
            Math.max(
              ...corners.map((corner) => V.distance(corner, recentered)),
            ) || 1;
          return outlineFrom(recentered, recenteredLength, false);
        }
        if (type === "stalled") return undefined;
        if (
          most === -Infinity ||
          x * place.x + z * place.z - most >
            Math.max(tolerance, near, ROUNDING * Math.abs(most))
        ) {
          let duplicate: boolean = false;
          for (let i: number = 0; i < places.length; ++i) {
            const other: ILoadPlace = places[i]!;
            if (
              AutoMovieGeometryMath.hypot(other.x - place.x, other.z - place.z) <=
              near
            ) {
              duplicate = true;
              break;
            }
          }
          if (!duplicate || places.length === 0) places.push(place);
        }
      }
      region = boundLoadPlaces(places, near);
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
        bears: true,
        corners: region.corners.map(shift),
        sides: region.sides
          .filter(({ most }) => most < (1 - ROUNDING) * OPEN * length)
          .map(({ x, z, most }) => ({
            x,
            z,
            most: most + x * about.x + z * about.z,
          })),
      };
    }
    return undefined;
  };
  return outlineFrom(initialAbout, initialLength, true);
}

/**
 * Distance beyond which the region counts as open, in sizes of the contacts. To bear a load
 * there they would have to push against each other with about as many times its force.
 */
const OPEN: number = 1e3;

/** Part of a distance by which the program may round it. */
const ROUNDING: number = 1e-6;

/** Maximum cutting-plane refinement rounds before reporting a stalled search. */
const MAX_ROUNDS: number = 512;
