import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { excludesRoundSupport } from "./excludesRoundSupport";
import { findBoundedFeasiblePlace } from "./findBoundedFeasiblePlace";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { probeUnboxedDirection } from "./probeUnboxedDirection";
import { supportExtent } from "./supportExtent";

/**
 * Outline what contacts with limits bear on any planes.
 *
 * It begins with the farthest places in four directions and looks along the direction of
 * each side that it has. It reduces the permitted side gap at each vertex by
 * the cosine of half the angle between the incident normals. This bounds
 * the distance of points beyond a corner as well as those across a side.
 *
 * Whenever a boxed side reaches the artificial `±box` search limit, unboxed directional
 * probes (`farthest = Infinity`) verify whether the region actually extends to a finite
 * point beyond `box` (expanding the search box to enclose it without clipping) or is
 * certified unbounded (`quadraticStatus === "unbounded"`). An uncertified clipped side
 * never drops a boundary silently and returns `undefined`.
 *
 * @param tolerance How far a place may pass a side, metres.
 * @param unresolved Report the last uncertified refinement to the owner of the finding.
 * @returns Nothing where a search ended without an answer.
 */
export function measureBoundedSupport(
  question: IBearingQuestion,
  tolerance: number,
  witnesses: boolean = true,
  prepareSearch: IBoundedSupportSolver["search"] = prepareBoundedSupportSolver().search,
  unresolved?: (reason: string) => void,
): ILoadRegion | undefined {
  const { contacts, height } = question;
  const near = Math.min(question.near, tolerance);
  const bounded = question.tolerance === tolerance ? question : { ...question, tolerance };
  const corners: readonly IAutoMovieVector3[] = contacts.flatMap(
    (contact) => contact.corners,
  );
  const initialAbout: IAutoMovieVector3 = { ...AutoMovieGeometryVector3.mean(corners), y: height };
  const initialLength: number = supportExtent(corners, initialAbout);

  const outlineFrom = (
    about: IAutoMovieVector3,
    length: number,
    box: number,
    allowRecenter: boolean,
    expandLeft: number,
  ): ILoadRegion | undefined => {
    const search = prepareSearch(bounded, about, length, box, witnesses);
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
    let uncertainty = 0;
    const stalled = (reason: string): undefined => {
      unresolved?.(reason);
      return undefined;
    };
    let region: ILoadRegion = { bears: false, sides: [], corners: [] };
    for (let round: number = 0; round < MAX_ROUNDS; ++round) {
      const known: number = places.length;
      let unmetGap: boolean = false;
      let excess = 0;
      for (const [side, [x, z, most]] of ways.entries()) {
        const { type, place, error = 0 } = reach(x, z);
        if (type === "none") {
          if (!allowRecenter) return undefined;
          // Verify global emptiness without artificial `±box` bounds before reporting `bears: false`.
          const unboxed = findBoundedFeasiblePlace(question, about, length);
          if (unboxed.type === "empty")
            return excludesRoundSupport(question, about, length)
              ? { bears: false, sides: [], corners: [] }
              : undefined;
          if (unboxed.type === "stalled") return undefined;
          const recentered: IAutoMovieVector3 = {
            x: about.x + unboxed.x,
            y: height,
            z: about.z + unboxed.z,
          };
          const recenteredLength: number = supportExtent(corners, recentered);
          return outlineFrom(
            recentered,
            recenteredLength,
            OPEN * recenteredLength,
            false,
            expandLeft,
          );
        }
        if (type === "stalled")
          return stalled(`The directional search stalled in round ${round + 1} along (${x}, ${z}) before it could bound the gap.`);
        // At a corner the nearest normal may bisect the angle between
        // two sides. Either side sees at least cos(half that angle) of
        // the miss. Include the displacement of computed witnesses too.
        const wantGap = most === -Infinity ? tolerance :
          (tolerance - uncertainty) * cornerFactor(region, side);
        const gap: number =
          most === -Infinity ? Infinity : x * place.x + z * place.z - most + error;
        if (gap > wantGap) {
          if (most !== -Infinity) excess = Math.max(excess, gap - wantGap);
          let duplicate: boolean = false;
          for (let i: number = 0; i < places.length; ++i) {
            const other: ILoadPlace = places[i]!;
            if (AutoMovieGeometryVector3.horizontalDistance(other, place) <= near) {
              duplicate = true;
              break;
            }
          }
          if (!duplicate || places.length === 0) {
            places.push(place);
            uncertainty = Math.max(uncertainty, error);
          } else if (most !== -Infinity) unmetGap = true;
        }
      }
      if (places.length > known) {
        if (round + 1 === MAX_ROUNDS)
          return stalled(`After ${MAX_ROUNDS} rounds the last measured side gap exceeded its allowance by up to ${excess} m. The new outline remains unverified.`);
        region = boundLoadPlaces(places, near);
        ways = region.sides.map(({ x, z, most }) => [x, z, most]);
        continue;
      }
      if (unmetGap)
        return stalled(`No new corner resolved the measured side gap in round ${round + 1}. The largest excess over the side allowance was ${excess} m.`);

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
          if (probe.type === "stalled")
            return stalled("An unboxed search could not certify whether the support boundary continues beyond the box.");
          if (probe.type === "unbounded") {
            if (i < clippedSides.length) provenOpen.add(clippedSides[i]!.index);
          } else {
            anyFinite = true;
            const ext: number = Math.max(Math.abs(probe.x), Math.abs(probe.z));
            if (ext > maxFiniteExtent) maxFiniteExtent = ext;
          }
        }
        if (anyFinite) {
          if (expandLeft <= 0)
            return stalled(`The search reached its expansion limit at a box half-width of ${box} m with a finite directional witness at extent ${maxFiniteExtent} m.`);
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

/** Half the length of the sum of adjacent unit normals is the half-angle cosine. */
function cornerFactor({ sides, corners }: ILoadRegion, side: number): number {
  // A point and a segment have perpendicular end caps, in no cyclic order.
  if (corners.length <= 2) return Math.SQRT1_2;
  const { x, z } = sides[side]!;
  const half = (other: number): number => {
    const next = sides[(other + sides.length) % sides.length]!;
    return 0.5 * AutoMovieGeometryMath.hypot(x + next.x, z + next.z);
  };
  return Math.min(1, half(side - 1), half(side + 1));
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
