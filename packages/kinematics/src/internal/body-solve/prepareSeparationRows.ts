import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type { AutoMovieHumanoidBone as Bone, IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";
import type { IBodyClearance } from "./IBodyClearance";
import type { IBodySource } from "./IBodySource";

/** Metres beyond the gap from which the solve watches a pair before it is too deep. */
const BAND: number = Film.FILM_SELF;

/**
 * Prepare the rows that keep the pairs of a set apart at one instant.
 *
 * Each instant watches the pairs that are near at first and those that a solve
 * has pushed together.
 *
 * @param props.bodies For each body of the set the actor that moves it, null for
 *   one that stays where it is.
 * @param props.placements Where the bones of each body are. They follow the poses.
 * @param props.limit Metres that film admits a pair to overlap. The gap of the set
 *   lies the precision of the curve inside it.
 * @param props.excludes Leaves out a pair that something else places.
 */
export function prepareSeparationRows(props: {
  readonly set: Separation.ISeparationSet;
  readonly bodies: readonly (IBodyClearance.IActor | null)[];
  readonly placements: readonly Float64Array[];
  readonly limit: number;
  excludes?(pair: Separation.ISeparationPair): boolean;
}): IBodyClearance {
  const { set, bodies, placements, limit, excludes } = props;
  const out: Separation.ISeparation = Separation.createSeparation();
  /** First column of each body. */
  const starts: number[] = [];
  let width: number = 0;
  for (const body of bodies) {
    starts.push(width);
    width += body?.count ?? 0;
  }
  /** The watched pairs. A pair keeps its row. */
  const watched = new Set<number>();
  let pairs: readonly number[] = [];
  let opened: IBodySource.IRows = { kinds: new Uint8Array(0), values: new Float64Array(0), slopes: new Float64Array(0) };
  /** Watch the pairs that are closer than a distance, and tell whether one is new. */
  function widen(band: number): boolean {
    const before: number = watched.size;
    for (const pair of set.near(placements, band, excludes)) watched.add(pair);
    return watched.size > before;
  }
  /** Add how one part's point moves along a direction. */
  function add({ body, bone }: Separation.ISeparationPart, point: Vector, along: Vector, row: number): void {
    bodies[body]?.pose.pointSlope(bone as Bone, point, along, BodyRow.metre, opened.slopes, row * width + starts[body]!);
  }
  const source: IBodySource = {
    columns: bodies.flatMap((body) => body ? [{ type: "change", actor: body.actor }] : []),
    open(): IBodySource.IRows {
      if (pairs.length !== watched.size) {
        pairs = [...watched];
        opened = { kinds: new Uint8Array(pairs.length).fill(Solve.ConstrainedRow.atMost),
          values: new Float64Array(pairs.length), slopes: new Float64Array(pairs.length * width) };
      }
      return opened;
    },
    name(row: number): string {
      const { first, second } = set.pairs[pairs[row]!]!;
      return `${first.bone}/${second.bone}`;
    },
    unit: () => ({ amount: 1 / BodyRow.metre, unit: "m" }),
    read(): void {
      for (const [i, pair] of pairs.entries()) {
        set.read(pair, placements, out);
        opened.values[i] = BodyRow.metre * (set.pairs[pair]!.gap - out.distance);
      }
    },
    slope(): void {
      opened.slopes.fill(0);
      for (const [i, pair] of pairs.entries()) {
        const { first, second } = set.pairs[pair]!;
        set.read(pair, placements, out);
        const { normal, pointA, pointB } = out;
        add(second, pointB, { x: -normal.x, y: -normal.y, z: -normal.z }, i);
        add(first, pointA, normal, i);
      }
    },
    // The parts turn about each other, and the direction between them counts as fixed.
    bend(forces, matrix): void {
      for (const [i, pair] of pairs.entries()) {
        if (forces[i] === 0) continue;
        const { first, second } = set.pairs[pair]!;
        set.read(pair, placements, out);
        const { normal, pointA, pointB } = out;
        for (const [{ body, bone }, point, sign] of [[first, pointA, 1], [second, pointB, -1]] as const)
          bodies[body]?.pose.pointBend(bone as Bone, point, normal, sign * BodyRow.metre * forces[i]!, matrix,
            starts[body]! * (width + 1), width);
      }
    },
  };
  return {
    source,
    approach: () => void widen(BAND),
    touch: (): boolean => widen(0),
    share(): number {
      let depth: number = 0;
      // The gap lies the refinement inside the limit, so this finds what overlaps.
      for (const pair of set.near(placements, limit - Film.FILM_REFINEMENT, excludes)) {
        set.read(pair, placements, out);
        depth = Math.max(depth, -out.distance);
      }
      return depth / limit;
    },
  };
}
