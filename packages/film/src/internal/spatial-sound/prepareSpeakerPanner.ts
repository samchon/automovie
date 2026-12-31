import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/** Points whose heights over a plane differ by less lie in the same facet. */
const COPLANAR: number = 1e-9;

/**
 * Cosine of 35 degrees. A point as near as that to each of the six axes keeps
 * the listener inside the hull, because no direction is more than 54.8 degrees
 * from an axis.
 */
const NEAR: number = AutoMovieGeometryMath.cos((35 * Math.PI) / 180);

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -1 },
];

/**
 * Prepare the gains of loudspeakers for a source in any direction.
 *
 * The directions of the loudspeakers span a convex hull around the listener, and
 * a source is heard from the three corners of the facet that it lies behind, by
 * the shares that add up to its direction. The gains are then scaled until
 * their squares sum to one. Where no loudspeaker stands near one of the six axes,
 * an imagined one closes the hull there and sends its share to the
 * loudspeakers next to it. A facet of more than three corners is split around
 * an imagined one in its middle, which keeps its symmetry.
 *
 * @reference [EBU ADM Renderer](https://github.com/ebu/ebu_adm_renderer): point-source triplet and virtual n-gon panning
 * @param speakers Unit vectors to one or more loudspeakers.
 */
export function prepareSpeakerPanner(
  speakers: readonly IAutoMovieVector3[],
): (direction: IAutoMovieVector3) => readonly number[] {
  const points: readonly IAutoMovieVector3[] = [
    ...speakers,
    ...AXES.filter((axis): boolean => speakers.every((speaker): boolean => dot(axis, speaker) < NEAR)),
  ];
  const facets: readonly (readonly number[])[] = hullFacets(points);

  /** The equal powers of several corners, added as amplitudes. */
  function blend(sends: readonly (readonly number[])[]): readonly number[] {
    return speakers.map((_, n): number =>
      sends.reduce((sum, send): number => sum + send[n]!, 0) / Math.sqrt(sends.length));
  }
  function own(index: number): readonly number[] {
    return speakers.map((_, n): number => (n === index ? 1 : 0));
  }
  const sends: readonly (readonly number[])[] = points.map((
    _,
    index,
  ): readonly number[] => {
    if (index < speakers.length) return own(index);
    const near: ReadonlySet<number> = new Set(facets.filter((facet): boolean => facet.includes(index)).flat()
      .filter((other): boolean => other < speakers.length));
    return blend((near.size === 0 ? speakers.map((_speaker, n): number => n) : [...near]).map(own));
  });

  const triangles: readonly ITriangle[] = facets.flatMap((
    facet,
  ): ITriangle[] => {
    const corners: { at: IAutoMovieVector3; send: readonly number[] }[] =
      facet.map((index) => ({ at: points[index]!, send: sends[index]! }));
    if (corners.length === 3) return triangle(corners);
    const middle: (typeof corners)[number] = {
      at: normalize(corners.reduce((sum, { at }): IAutoMovieVector3 => add(sum, at), { x: 0, y: 0, z: 0 })),
      send: blend(corners.map(({ send }): readonly number[] => send)),
    };
    return corners.flatMap((corner, i): ITriangle[] => triangle([corner, corners[(i + 1) % corners.length]!, middle]));
  });

  const speakerCount: number = speakers.length;

  return (direction: IAutoMovieVector3): readonly number[] => {
    const dx: number = direction.x;
    const dy: number = direction.y;
    const dz: number = direction.z;
    let best: ITriangle = triangles[0]!;
    let least: number = -Infinity;
    let bestD0: number = best.r0.x * dx + best.r0.y * dy + best.r0.z * dz;
    let bestD1: number = best.r1.x * dx + best.r1.y * dy + best.r1.z * dz;
    let bestD2: number = best.r2.x * dx + best.r2.y * dy + best.r2.z * dz;
    const firstLowest: number = Math.min(bestD0, bestD1, bestD2);
    if (firstLowest > least) least = firstLowest;
    // Each share is positive in the facet that holds the direction.
    for (let i: number = 1; i < triangles.length; ++i) {
      const candidate: ITriangle = triangles[i]!;
      const r0: IAutoMovieVector3 = candidate.r0;
      const r1: IAutoMovieVector3 = candidate.r1;
      const r2: IAutoMovieVector3 = candidate.r2;
      const d0: number = r0.x * dx + r0.y * dy + r0.z * dz;
      const d1: number = r1.x * dx + r1.y * dy + r1.z * dz;
      const d2: number = r2.x * dx + r2.y * dy + r2.z * dz;
      const lowest: number = Math.min(d0, d1, d2);
      if (lowest <= least) continue;
      least = lowest;
      best = candidate;
      bestD0 = d0;
      bestD1 = d1;
      bestD2 = d2;
    }
    const share0: number = Math.max(0, bestD0);
    const share1: number = Math.max(0, bestD1);
    const share2: number = Math.max(0, bestD2);
    const send0: readonly number[] = best.s0;
    const send1: readonly number[] = best.s1;
    const send2: readonly number[] = best.s2;
    const gains: number[] = new Array<number>(speakerCount);
    let sumSq: number = 0;
    for (let n: number = 0; n < speakerCount; ++n) {
      const gain: number =
        (share0 * send0[n]! + share1 * send1[n]!) + share2 * send2[n]!;
      gains[n] = gain;
      sumSq += gain * gain;
    }
    const power: number = Math.sqrt(sumSq);
    for (let n: number = 0; n < speakerCount; ++n) gains[n] = gains[n]! / power;
    return gains;
  };
}

/** Three corners of the hull, with what each sends to the loudspeakers. */
interface ITriangle {
  /** Rows that give the share of each corner in a direction. */
  readonly r0: IAutoMovieVector3;
  readonly r1: IAutoMovieVector3;
  readonly r2: IAutoMovieVector3;
  readonly s0: readonly number[];
  readonly s1: readonly number[];
  readonly s2: readonly number[];
}

/** Prepare three corners, or none when two of them share a place. */
function triangle(
  corners: readonly { at: IAutoMovieVector3; send: readonly number[] }[],
): ITriangle[] {
  const c0: { at: IAutoMovieVector3; send: readonly number[] } = corners[0]!;
  const c1: { at: IAutoMovieVector3; send: readonly number[] } = corners[1]!;
  const c2: { at: IAutoMovieVector3; send: readonly number[] } = corners[2]!;
  const a: IAutoMovieVector3 = c0.at;
  const b: IAutoMovieVector3 = c1.at;
  const c: IAutoMovieVector3 = c2.at;
  const bc: IAutoMovieVector3 = cross(b, c);
  const volume: number = dot(a, bc);
  if (Math.abs(volume) <= COPLANAR) return [];
  const invVolume: number = 1 / volume;
  return [
    {
      r0: scale(bc, invVolume),
      r1: scale(cross(c, a), invVolume),
      r2: scale(cross(a, b), invVolume),
      s0: c0.send,
      s1: c1.send,
      s2: c2.send,
    },
  ];
}

/** The corners of each facet of the convex hull around the origin, in a ring. */
function hullFacets(
  points: readonly IAutoMovieVector3[],
): (readonly number[])[] {
  const facets: Map<string, readonly number[]> = new Map();
  for (let i: number = 0; i < points.length; ++i)
    for (let j: number = i + 1; j < points.length; ++j)
      for (let k: number = j + 1; k < points.length; ++k) {
        const across: IAutoMovieVector3 = cross(
          subtract(points[j]!, points[i]!),
          subtract(points[k]!, points[i]!),
        );
        const size: number = Math.sqrt(dot(across, across));
        if (size <= COPLANAR) continue;
        const side: number = Math.sign(dot(across, points[i]!));
        const normal: IAutoMovieVector3 = scale(across, side / size);
        const height: number = dot(normal, points[i]!);
        if (
          height <= COPLANAR ||
          points.some((point): boolean => dot(normal, point) > height + COPLANAR)
        )
          continue;
        const members: number[] = [...points.keys()].filter(
          (n): boolean => dot(normal, points[n]!) >= height - COPLANAR,
        );
        const key: string = members.join();
        if (facets.has(key)) continue;
        // Angles around the normal bring the corners into a ring.
        const first: IAutoMovieVector3 = normalize(
          subtract(points[members[0]!]!, scale(normal, height)),
        );
        const second: IAutoMovieVector3 = cross(normal, first);
        const angle = (n: number): number => AutoMovieGeometryMath.atan2(
          dot(points[n]!, second),
          dot(points[n]!, first),
        );
        facets.set(
          key,
          members.sort((a, b): number => angle(a) - angle(b)),
        );
      }
  return [...facets.values()];
}
