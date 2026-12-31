import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IHumanNailTexels } from "./IHumanNailTexels";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { weighHumanNailBed } from "./weighHumanNailBed";
import { weighHumanNailMoon } from "./weighHumanNailMoon";

/**
 * Read the colour of the nails over the triangles of one rest skin for an image.
 *
 * The free edge of a short nail is about as wide as a triangle, so weights stored
 * per vertex would draw it as a spot, and its colour would run out over the skin
 * along the edges of the mesh. The vertices of a nail therefore carry the light
 * colour of the edge, which no other colour here passes. The image darkens the
 * bed, leaves it paler in the half moon and ends the nail on a smooth outline: its
 * free border, its sides and the arc at its root (`placeHumanNails`). What lies
 * past them has the colour of the skin around that nail, however the triangles
 * step along it.
 *
 * @param regions The located regions.
 * @param corners Three vertices per triangle.
 * @param coordinates Owner, station and phase per vertex.
 * @param tone Colours of the regions, of which the bed and the edge are read.
 * @param factors Vertex colours over the base, three per vertex.
 * @returns The reader, or null without nails.
 */
export function prepareHumanNailTexels(
  { nail, edge, nailPlaces, nailSides, nailRoots }:
    Pick<IHumanSkinRegions, "nail" | "edge" | "nailPlaces" | "nailSides" | "nailRoots">,
  corners: ArrayLike<number>,
  coordinates: ArrayLike<number>,
  { regions }: Pick<IHumanSkinTone, "regions">,
  factors: ArrayLike<number>,
): IHumanNailTexels | null {
  if (nail.vertices.length === 0) return null;
  const [bedColor, edgeColor]: readonly (readonly [number, number, number])[] = [
    regions.nail!.rgb,
    regions.edge!.rgb,
  ];
  const plate: Uint8Array = new Uint8Array(nailPlaces.length);
  for (const { vertices } of [nail, edge])
    for (let i: number = 0; i < vertices.length; ++i) plate[vertices[i]!] = 1;
  const around: Map<number, readonly number[]> = averageSkin(
    plate,
    corners,
    coordinates,
    factors,
  );
  const bareOf = (vertex: number, c: number): number => {
    const beside: number | undefined = plate[vertex] === 1
      ? around.get(coordinates[3 * vertex]!)?.[c]
      : undefined;
    if (beside !== undefined) return beside;
    return factors[3 * vertex + c]!;
  };
  function locate(
    triangle: number,
    weights: readonly [number, number, number],
  ): { share: number; bed: number; whole: number } {
    const whole: number = weights.reduce(
      (sum: number, weight: number): number => sum + Math.max(0, weight),
      0,
    );
    let own: number = 0;
    let place: number = 0;
    let side: number = 0;
    let root: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const weight: number = Math.max(0, weights[k]!);
      const vertex: number = corners[3 * triangle + k]!;
      own += plate[vertex]! * weight;
      place += weight / whole * nailPlaces[vertex]!;
      side += weight / whole * nailSides[vertex]!;
      root += weight / whole * nailRoots[vertex]!;
    }
    // No colour of a nail reaches a vertex of the skin, where the next triangle has none.
    const touched: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, REACH, own / whole);
    return {
      share: touched * (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 1 + BLEND, place)) *
        (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 1 + FLANK, side)) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-BLEND, 0, root),
      bed: weighHumanNailBed(place, side) * (1 - PALE * weighHumanNailMoon(place, side)),
      whole,
    };
  }
  return {
    triangles: Uint8Array.from({ length: corners.length / 3 }, (_, t): number =>
      plate[corners[3 * t]!]! | plate[corners[3 * t + 1]!]! | plate[corners[3 * t + 2]!]!),
    weigh: (triangle, weights): number => locate(triangle, weights).share,
    read(triangle, weights, out): void {
      const { share, bed, whole }: ReturnType<typeof locate> = locate(triangle, weights);
      for (let c: number = 0; c < 3; ++c) {
        let drawn: number = 0;
        let bare: number = 0;
        for (let k: number = 0; k < 3; ++k) {
          const vertex: number = corners[3 * triangle + k]!;
          const weight: number = Math.max(0, weights[k]!) / whole;
          drawn += weight * factors[3 * vertex + c]!;
          bare += weight * bareOf(vertex, c);
          // The nail's own colour is the light one of its vertices.
          if (plate[vertex] === 1) out[c] = factors[3 * vertex + c]!;
        }
        const nailed: number = share === 0 ? 0 : out[c]! * (1 - bed * (1 - bedColor![c]! / edgeColor![c]!));
        out[c] = drawn > 0 ? Math.min(1, (share * nailed + (1 - share) * bare) / drawn) : 1;
      }
    },
  };
}

/** Mean colour of the skin that touches each nail, per owner. */
function averageSkin(
  plate: Uint8Array,
  corners: ArrayLike<number>,
  coordinates: ArrayLike<number>,
  factors: ArrayLike<number>,
): Map<number, readonly number[]> {
  const sums: Map<number, number[]> = new Map();
  for (let i: number = 0; i < corners.length; i += 3) {
    const own: number | undefined = [0, 1, 2].map((k: number): number => corners[i + k]!).find(
      (v: number): boolean => plate[v] === 1,
    );
    if (own === undefined) continue;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = corners[i + k]!;
      if (plate[v] === 1) continue;
      const sum: number[] = sums.get(coordinates[3 * own]!) ?? [0, 0, 0, 0];
      for (let c: number = 0; c < 3; ++c)
        sum[c] = sum[c]! + factors[3 * v +
        c]!;
      sum[3] = sum[3]! + 1;
      sums.set(coordinates[3 * own]!, sum);
    }
  }
  return new Map([...sums].map((
    [owner, [r, g, b, count]],
  ): [number, readonly number[]] =>
    [owner, [r! / count!, g! / count!, b! / count!]]));
}

/** Own: share of a triangle over which a nail that passes its own vertices runs out toward the skin's. */
const REACH: number = 0.35;

/** Own: square of the place across over which a nail ends at its sides, 0.3 mm on a nail 9 mm wide. */
const FLANK: number = 0.14;

/** ESTIMATE: share of the light edge's colour in the half moon. */
const PALE: number = 0.4;

/** Own: length past the free border over which a nail ends, 0.4 mm on a nail of 10 mm. */
const BLEND: number = 0.04;
