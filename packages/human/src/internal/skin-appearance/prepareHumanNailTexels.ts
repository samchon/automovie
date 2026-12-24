import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import type { IHumanNailTexels } from "./IHumanNailTexels";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { weighHumanNailBed } from "./weighHumanNailBed";

/**
 * Read the colour of the nails over the triangles of one rest skin for an image.
 *
 * The free edge of a short nail is about as wide as a triangle, so weights stored
 * per vertex would draw it as a spot, and its colour would run out over the skin
 * along the edges of the mesh. The vertices of a nail therefore carry the light
 * colour of the edge, which no other colour here passes. The image darkens the
 * bed, ends the nail on its free border and gives what lies past it the colour of
 * the skin around that nail. Beside the nail the skin has its own colour back
 * within `1 - RIM` of a triangle.
 *
 * @param regions The located regions.
 * @param corners Three vertices per triangle.
 * @param coordinates Owner, station and phase per vertex.
 * @param tone Colours of the bed and the edge.
 * @param factors Vertex colours over the base, three per vertex.
 * @returns The reader, or null without nails.
 */
export function prepareHumanNailTexels(
  { nail, edge, nailPlaces, nailSides }: Pick<IHumanSkinRegions, "nail" | "edge" | "nailPlaces" | "nailSides">,
  corners: ArrayLike<number>,
  coordinates: ArrayLike<number>,
  tone: Pick<IHumanSkinTone, "nail" | "edge">,
  factors: ArrayLike<number>,
): IHumanNailTexels | null {
  if (nail.vertices.length === 0) return null;
  const plate: Uint8Array = new Uint8Array(nailPlaces.length);
  for (const { vertices } of [nail, edge])
    for (let i: number = 0; i < vertices.length; ++i) plate[vertices[i]!] = 1;
  const around: Map<number, readonly number[]> = averageSkin(plate, corners, coordinates, factors);
  const bareOf = (vertex: number, c: number): number => {
    const beside: number | undefined = plate[vertex] === 1 ? around.get(coordinates[3 * vertex]!)?.[c] : undefined;
    if (beside !== undefined) return beside;
    return factors[3 * vertex + c]!;
  };
  function locate(triangle: number, weights: readonly [number, number, number]): { share: number; bed: number; whole: number } {
    let whole: number = 0;
    let own: number = 0;
    let place: number = 0;
    let side: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const weight: number = Math.max(0, weights[k]!);
      whole += weight;
      const vertex: number = corners[3 * triangle + k]!;
      if (plate[vertex] === 0) continue;
      own += weight;
      place += weight * nailPlaces[vertex]!;
      side += weight * nailSides[vertex]!;
    }
    if (own === 0) return { share: 0, bed: 0, whole };
    const inside: number = Math.max(0, (own / whole - RIM) / (1 - RIM));
    return {
      share: inside * (1 - smoothHumanRelief(1, 1 + BLEND, place / own)),
      bed: weighHumanNailBed(place / own, side / own),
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
        const nailed: number = share === 0 ? 0 : out[c]! * (1 - bed * (1 - tone.nail.rgb[c]! / tone.edge.rgb[c]!));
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
      (v: number): boolean => plate[v] === 1);
    if (own === undefined) continue;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = corners[i + k]!;
      if (plate[v] === 1) continue;
      const sum: number[] = sums.get(coordinates[3 * own]!) ?? [0, 0, 0, 0];
      for (let c: number = 0; c < 3; ++c) sum[c] = sum[c]! + factors[3 * v + c]!;
      sum[3] = sum[3]! + 1;
      sums.set(coordinates[3 * own]!, sum);
    }
  }
  return new Map([...sums].map(([owner, [r, g, b, count]]): [number, readonly number[]] =>
    [owner, [r! / count!, g! / count!, b! / count!]]));
}

/** Own: share of a triangle at which the colour of the nail beside it has run out. */
const RIM: number = 0.7;

/** Own: length past the free border over which a nail ends, 0.4 mm on a nail of 10 mm. */
const BLEND: number = 0.04;
