import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type { AutoMovieHumanoidBone as Bone, IAutoMovieModelProducts, IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";

/**
 * Metres that two parts of one body may sink into each other as flesh gives
 * way. It leaves the curve between two solved instants most of what film shows.
 */
const DEPTH: number = 0.3 * Film.FILM_SELF;
/** Metres beyond it from which the solve watches a pair before anything touches. */
const BAND: number = 0.03;

/**
 * Prepare the rows that keep the parts of one body out of each other.
 *
 * Only parts that the solve can move against each other make a pair, so the
 * fingers of one hand do not. Each instant watches the pairs that are near at
 * first and those that a solve has pushed together.
 */
export function prepareBodyClearance(body: Solve.IArticulatedBody, props: {
  readonly segments: IAutoMovieModelProducts.IHumanSegments;
  readonly parents: ReadonlyMap<string, string | null>;
}) {
  const { segments, collisionExclusions, joints } = props.segments;
  const names: ReadonlySet<string> = new Set(body.bones);
  const moving: ReadonlySet<string | null> = new Set(body.variables.map(({ bone }) => bone));
  const carrier = (bone: string): string | null => {
    let at: string | null = bone;
    while (at !== null && !moving.has(at)) at = props.parents.get(at) ?? null;
    return at;
  };
  const set: Separation.ISeparationSet = Separation.prepareSeparationSet({
    bodies: [{ bones: body.bones, segments: segments.filter(({ bone }) => names.has(bone)), joints, collisionExclusions }],
    gap: (first, second) => carrier(first.bone) === carrier(second.bone) ? null : -DEPTH,
  });
  const out: Separation.ISeparation = Separation.createSeparation();
  const { count } = body;

  /** Watch one instant through its pose. Every function reads the pose as it was moved last. */
  return function open(pose: Solve.IArticulatedPose) {
    const watched = new Set<number>();
    /** Watch the pairs that are closer than a distance, and tell whether one is new. */
    function widen(band: number): boolean {
      const before: number = watched.size;
      for (const pair of set.near([pose.world], band)) watched.add(pair);
      return watched.size > before;
    }
    return {
      /** Watch the pairs that may come to touch. */
      approach: () => void widen(BAND),
      /** Watch the pairs that overlap, and tell whether one was not watched. */
      touch: (): boolean => widen(-DEPTH / 2),
      /** The share that the deepest overlap takes of what film shows. */
      share(): number {
        let depth: number = -Infinity;
        for (const pair of set.near([pose.world], DEPTH)) {
          set.read(pair, [pose.world], out);
          depth = Math.max(depth, -out.distance);
        }
        return Math.max(depth, 0) / Film.FILM_SELF;
      },
      rows() {
        const pairs: readonly number[] = [...watched];
        const values: Float64Array = new Float64Array(pairs.length);
        const slopes: Float64Array = new Float64Array(pairs.length * count);
        return {
          group: { kinds: new Uint8Array(pairs.length).fill(Solve.ConstrainedRow.atMost), values, slopes },
          name(row: number): string {
            const { first, second } = set.pairs[pairs[row]!]!;
            return `${first.bone}/${second.bone}`;
          },
          read(): void {
            for (const [i, pair] of pairs.entries()) {
              set.read(pair, [pose.world], out);
              values[i] = BodyRow.metre * (-DEPTH - out.distance);
            }
          },
          slope(): void {
            slopes.fill(0);
            for (const [i, pair] of pairs.entries()) {
              const { first, second } = set.pairs[pair]!;
              set.read(pair, [pose.world], out);
              const { normal, pointA, pointB } = out;
              const back: Vector = { x: -normal.x, y: -normal.y, z: -normal.z };
              pose.pointSlope(second.bone as Bone, pointB, back, BodyRow.metre, slopes, i * count);
              pose.pointSlope(first.bone as Bone, pointA, normal, BodyRow.metre, slopes, i * count);
            }
          },
        };
      },
    };
  };
}
