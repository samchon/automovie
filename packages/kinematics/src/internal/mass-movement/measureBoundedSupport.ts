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
import { probeUnboxedDirection } from "./probeUnboxedDirection";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";

/**
 * Outline what contacts with limits bear on any planes.
 *
 * It begins with the farthest places in four directions and looks along the direction of
 * each side that it has, until none is passed by more than the tolerance. The region is
 * convex, so the outline lies inside it.
 *
 * Whenever a boxed side reaches the artificial `±box` search limit, unboxed directional
 * probes (`farthest = Infinity`) verify whether the region actually extends to a finite
 * point beyond `box` (expanding the search box to enclose it without clipping) or is
 * certified unbounded (`quadraticStatus === "unbounded"`). An uncertified clipped side
 * never drops a boundary silently and returns `undefined`.
 *
 * @param tolerance How far a place may pass a side, metres.
 * @returns Nothing where a search ended without an answer.
 */
export function measureBoundedSupport(
  question: IBearingQuestion,
  tolerance: number,
  witnesses: boolean = true,
  prepareSearch: IBoundedSupportSolver["search"] = prepareBoundedSupportSolver().search,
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
    box: number,
    allowRecenter: boolean,
    expandLeft: number,
  ): ILoadRegion | undefined => {
    const search = prepareSearch(
      question,
      about,
      length,
      box,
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
    const wantGap: number = Math.max(tolerance, near);
    let region: ILoadRegion = { bears: false, sides: [], corners: [] };
    for (let round: number = 0; round < MAX_ROUNDS; ++round) {
      const known: number = places.length;
      let unmetGap: boolean = false;
      for (const [x, z, most] of ways) {
        const { type, place } = reach(x, z);
        if (type === "none") {
          if (!allowRecenter) return undefined;
          // Verify global emptiness without artificial `±box` bounds before reporting `bears: false`.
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
          return outlineFrom(
            recentered,
            recenteredLength,
            OPEN * recenteredLength,
            false,
            expandLeft,
          );
        }
        if (type === "stalled") return undefined;
        // Separate requested geometric accuracy `wantGap` from large-coordinate scale:
        // never skip refinement by inflating `wantGap` with `1e-6 * Math.abs(most)`.
        const gap: number =
          most === -Infinity ? Infinity : x * place.x + z * place.z - most;
        if (gap > wantGap) {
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
          else if (most !== -Infinity) unmetGap = true;
        }
      }
      region = boundLoadPlaces(places, near);
      if (places.length > known) {
        ways = region.sides.map(({ x, z, most }) => [x, z, most]);
        continue;
      }
      if (unmetGap) return undefined;

      // Check whether any side or corner touched the artificial `±box` boundary.
      const clipLimit: number = (1 - CLIP_MARGIN) * box;
      const clippedSides: {
        readonly index: number;
        readonly x: number;
        readonly z: number;
      }[] = [];
      for (let i: number = 0; i < region.sides.length; ++i) {
        const side = region.sides[i]!;
        if (side.most >= clipLimit)
          clippedSides.push({ index: i, x: side.x, z: side.z });
      }
      const extraAxes: (readonly [number, number])[] = [];
      const addAxis = (ax: number, az: number): void => {
        if (
          clippedSides.some(({ x, z }) => x === ax && z === az) ||
          extraAxes.some(([x, z]) => x === ax && z === az)
        )
          return;
        extraAxes.push([ax, az]);
      };
      for (let i: number = 0; i < region.corners.length; ++i) {
        const c: ILoadPlace = region.corners[i]!;
        if (c.x >= clipLimit) addAxis(1, 0);
        if (c.x <= -clipLimit) addAxis(-1, 0);
        if (c.z >= clipLimit) addAxis(0, 1);
        if (c.z <= -clipLimit) addAxis(0, -1);
      }
      if (clippedSides.length > 0 || extraAxes.length > 0) {
        const probeDirs: readonly (readonly [number, number])[] = [
          ...clippedSides.map(({ x, z }) => [x, z] as const),
          ...extraAxes,
        ];
        const probes = probeUnboxedDirection(
          question,
          about,
          length,
          probeDirs,
        );
        let maxFiniteExtent: number = 0;
        let anyFinite: boolean = false;
        const provenOpen: Set<number> = new Set();
        for (let i: number = 0; i < probes.length; ++i) {
          const probe = probes[i]!;
          if (probe.type === "stalled") return undefined;
          if (probe.type === "unbounded") {
            if (i < clippedSides.length)
              provenOpen.add(clippedSides[i]!.index);
          } else {
            anyFinite = true;
            const ext: number = Math.max(Math.abs(probe.x), Math.abs(probe.z));
            if (ext > maxFiniteExtent) maxFiniteExtent = ext;
          }
        }
        if (anyFinite) {
          if (expandLeft <= 0)
            return undefined;
          const nextBox: number = Math.max(2 * maxFiniteExtent, 2 * box);
          // Doubling the reach of the search can overflow.
          if (nextBox === Infinity) return undefined;
          return outlineFrom(
            about,
            length,
            nextBox,
            allowRecenter,
            expandLeft - 1,
          );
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
            .filter((_, index) => !provenOpen.has(index))
            .map(({ x, z, most }) => ({
              x,
              z,
              most: most + x * about.x + z * about.z,
            })),
        };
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
        sides: region.sides.map(({ x, z, most }) => ({
          x,
          z,
          most: most + x * about.x + z * about.z,
        })),
      };
    }
    return undefined;
  };
  return outlineFrom(
    initialAbout,
    initialLength,
    OPEN * initialLength,
    true,
    MAX_BOX_EXPANDS,
  );
}

/**
 * Initial distance beyond which unboxed directional probes test whether the region is open
 * or extends to a larger finite bound, in sizes of the contacts.
 */
const OPEN: number = 1e3;

/** Relative margin inside `±box` that flags a clipped artificial box boundary. */
const CLIP_MARGIN: number = 1e-6;

/** Maximum box expansions for large finite regions extending past `±OPEN * length`. */
const MAX_BOX_EXPANDS: number = 4;

/** Maximum cutting-plane refinement rounds before reporting a stalled search. */
const MAX_ROUNDS: number = 512;
