import { AutoMovieGeometryVector3 } from "@automovie/geometry";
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
const NEAR: number = Math.cos((35 * Math.PI) / 180);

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
 * @reference EBU ADM Renderer, `ear/core/point_source.py`, classes `Triplet`,
 *   `VirtualNgon` and `PointSourcePannerDownmix`,
 *   https://github.com/ebu/ebu_adm_renderer/blob/master/ear/core/point_source.py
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

  return (direction: IAutoMovieVector3): readonly number[] => {
    let best: ITriangle = triangles[0]!;
    let least: number = -Infinity;
    // Each share is positive in the facet that holds the direction.
    for (const candidate of triangles) {
      const lowest: number = Math.min(
        ...candidate.rows.map((row): number => dot(row, direction)),
      );
      if (lowest <= least) continue;
      least = lowest;
      best = candidate;
    }
    const shares: number[] = best.rows.map((row): number =>
      Math.max(0, dot(row, direction)),
    );
    const gains: number[] = speakers.map((_, n): number =>
      shares.reduce(
        (sum, share, corner): number => sum + share * best.sends[corner]![n]!,
        0,
      ),
    );
    const power: number = Math.sqrt(
      gains.reduce((sum, gain): number => sum + gain * gain, 0),
    );
    return gains.map((gain): number => gain / power);
  };
}

/** Three corners of the hull, with what each sends to the loudspeakers. */
interface ITriangle {
  /** Rows that give the share of each corner in a direction. */
  readonly rows: readonly IAutoMovieVector3[];
  readonly sends: readonly (readonly number[])[];
}

/** Prepare three corners, or none when two of them share a place. */
function triangle(
  corners: readonly { at: IAutoMovieVector3; send: readonly number[] }[],
): ITriangle[] {
  const [a, b, c]: IAutoMovieVector3[] = corners.map(
    ({ at }): IAutoMovieVector3 => at,
  );
  const volume: number = dot(a!, cross(b!, c!));
  if (Math.abs(volume) <= COPLANAR) return [];
  return [
    {
      rows: [cross(b!, c!), cross(c!, a!), cross(a!, b!)].map(
        (row): IAutoMovieVector3 => scale(row, 1 / volume),
      ),
      sends: corners.map(({ send }): readonly number[] => send),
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
        const angle = (n: number): number => Math.atan2(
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
