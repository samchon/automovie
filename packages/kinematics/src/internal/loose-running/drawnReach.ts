import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { reachOf } from "../mass-leading/reachOf";
import { looseLinks } from "./looseLinks";

/**
 * Greatest distance between two places of a loose part when it is drawn out, with its thickness,
 * metres.
 *
 * Two points are never farther apart than the way along the matter between them. That way is at
 * most twice the longest one from a single point. Matter that gives way is drawn out by its own
 * weight and by that of the parts that lie on it. What hangs on it otherwise may draw it out
 * farther, which nobody knows beforehand.
 *
 * @param gravity Metres per second squared, without its direction.
 */
export function drawnReach(
  passes: Pick<IPasses, "boundReach" | "prepareClearance">,
  rig: IAutoMovieResolvedRig,
  part: number,
  gravity: number,
): number {
  const loose: IAutoMovieRigLoose = rig.rig.loose![part]!;
  if (loose.type === "joints") {
    const reaches: readonly number[] = looseLinks(rig, part).map((link) => {
      const { parent, last } = rig.links[link]!;
      return reachOf(
        passes,
        rig,
        parent,
        Array.from({ length: last - link + 1 }, (_, index) => link + index),
      );
    });
    return 2 * Math.max(0, ...reaches);
  }
  const { edges, thickness, stretch, weight } = readMatter(loose);
  const places: readonly IAutoMovieVector3[] = placesOf(loose);
  const ways: number[] = places.map((_, point) => (point === 0 ? 0 : Infinity));
  // Each round carries the ways on by one edge, and the matter has no more edges in a row than points.
  for (let more: boolean = true; more; ) {
    more = false;
    for (const [a, b] of edges) {
      const length: number = AutoMovieGeometryVector3.distance(
        places[a]!,
        places[b]!,
      );
      if (ways[a]! + length < ways[b]!)
        [ways[b], more] = [ways[a]! + length, true];
      if (ways[b]! + length < ways[a]!)
        [ways[a], more] = [ways[b]! + length, true];
    }
  }
  const longest: number = Math.max(0, ...ways);
  const { carries = [] } = loose;
  const load: number = carries.reduce(
    (sum, { mass = 0 }) => sum + mass,
    weight,
  );
  // Matter without any width where it hangs is bounded by nothing.
  const strain: number = stretch === null
    ? 0
    : stretch > 0
      ? (load * gravity) / stretch
      : Infinity;
  return (
    (longest === 0 ? 0 : 2 * longest * (1 + strain)) +
    Math.max(thickness, ...carries.map(({ reach = 0 }) => 2 * reach))
  );
}

/** What of a part of points bounds its reach. */
interface IDrawn {
  readonly edges: readonly (readonly [number, number])[];

  /** Metres of its matter beyond its points on both sides together. */
  readonly thickness: number;

  /** Newtons for each unit of strain over its whole width, or `null` when it cannot be stretched. */
  readonly stretch: number | null;

  /** Kilograms, no less than it has. */
  readonly weight: number;
}

function readMatter(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
): IDrawn {
  const places: readonly IAutoMovieVector3[] = placesOf(loose);
  const far = (a: number, b: number): number => AutoMovieGeometryVector3.distance(
    places[a]!,
    places[b]!,
  );
  if (loose.type === "cord") {
    const { closed, radius, stretch, density } = loose;
    const edges = places.flatMap(
      (_, point): readonly (readonly [number, number])[] =>
        point + 1 < places.length
          ? [[point, point + 1]]
          : closed && point > 0
            ? [[point, 0]]
            : [],
    );
    return {
      edges,
      thickness: 2 * radius,
      stretch,
      weight: density * edges.reduce((sum, [a, b]) => sum + far(a, b), 0),
    };
  }
  const size: 3 | 4 = loose.type === "sheet" ? 3 : 4;
  const cells: Uint32Array = loose.type === "sheet"
    ? loose.triangles
    : loose.tetrahedra;
  const edges: (readonly [number, number])[] = [];
  for (let cell: number = 0; cell < cells.length; cell += size)
    for (let one: number = 0; one < size; ++one)
      for (
      let other: number = one +
      1;
      other < size;
      ++other
    )
      edges.push([cells[cell + one]!, cells[cell + other]!]);
  const area = (a: number, b: number, c: number): number =>
    AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.cross(
        AutoMovieGeometryVector3.subtract(places[b]!, places[a]!),
        AutoMovieGeometryVector3.subtract(places[c]!, places[a]!),
      ),
    ) / 2;
  if (loose.type === "sheet") {
    const { thickness, density, stretch, across } = loose;
    let weight: number = 0;
    let narrowest: number = Infinity;
    for (let cell: number = 0; cell < cells.length; cell += 3) {
      const [a, b, c] = [cells[cell]!, cells[cell + 1]!, cells[cell + 2]!];
      weight += density * area(a, b, c);
      narrowest = Math.min(narrowest, far(a, b), far(b, c), far(c, a));
    }
    const weakest: number | null =
      stretch === null
        ? (across ?? null)
        : across === undefined || across === null
          ? stretch
          : Math.min(stretch, across);
    // At worst its whole weight hangs on the side of one triangle.
    return {
      edges,
      thickness,
      stretch: weakest === null || narrowest === Infinity
        ? null
        : weakest * narrowest,
      weight,
    };
  }
  let weight: number = 0;
  let narrowest: number = Infinity;
  for (let cell: number = 0; cell < cells.length; cell += 4) {
    const [a, b, c, d] = [
      cells[cell]!,
      cells[cell + 1]!,
      cells[cell + 2]!,
      cells[cell + 3]!,
    ];
    const edge = (point: number): IAutoMovieVector3 => AutoMovieGeometryVector3.subtract(
      places[point]!,
      places[a]!,
    );
    weight +=
      (loose.density *
      Math.abs(AutoMovieGeometryVector3.dot(edge(b), AutoMovieGeometryVector3.cross(edge(c), edge(d))))) / 6;
    narrowest =
      Math.min(narrowest, area(a, b, c), area(a, b, d), area(a, c, d), area(b, c, d));
  }
  return {
    edges,
    thickness: 0,
    stretch: narrowest === Infinity ? null : loose.stiffness * narrowest,
    weight,
  };
}

function placesOf(
  { rest }: IAutoMovieRigLooseMatter,
): readonly IAutoMovieVector3[] {
  return Array.from({ length: rest.length / 3 }, (_, point) => ({
    x: rest[3 * point]!,
    y: rest[3 * point + 1]!,
    z: rest[3 * point + 2]!,
  }));
}
