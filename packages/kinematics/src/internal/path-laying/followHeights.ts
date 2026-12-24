import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarIntersectionOperations,
  AutoMovieGeometrySurfaceGroundOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieHeightRule,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IWayPart } from "./IWayPart";
import { fitSpline } from "./fitSpline";
import { measureWay } from "./measureWay";
import { readPart } from "./readPart";
import { roundPoints } from "./roundPoints";
import { tellWay } from "./tellWay";

/** Most places at which the ground under one way is read. */
const MOST_KNOTS = AutoMovieGeometryMath.pow(2, 14);

/** Share of the tolerance by which the way may leave the heights that it reads. */
const ROUND_SHARE = 1 / 2;

/**
 * Lift a way over a ground, and keep the height over it that is there at the begin.
 *
 * The heights are read so close to each other that no form of the ground lies between two of
 * them. Within half of the tolerance they are rounded, so the way does not bend at every
 * edge of a cell, and an interval is halved while its middle is off by more than the whole.
 * The level places stay as they are. Outside of its border and over a hole the heights go on by
 * their own rule. A way that needs too many places is read as closely as they allow.
 *
 * @param corners Parameters at which the direction may jump. A height bends there as well.
 * @param findings Gets where the way leaves the ground, and heights that it misses.
 */
export function followHeights(
  place: IWayPart,
  { rule, boundary, holes }: IAutoMovieEnvironmentGroundGeometry,
  corners: readonly number[],
  tolerance: number,
  findings: StagedFinding[],
): IWayPart {
  const read = AutoMovieGeometrySurfaceGroundOperations.prepareSurfaceGround({
    height: rule,
  });
  const rings = [boundary, ...holes].map((ring) =>
    ring.map(({ x, z }) => ({ x, y: z })),
  );
  const level: readonly number[] = place.coefficients.map(
    (value, index) => (Math.floor(index / 4) % 3 === 1 ? 0 : value),
  );
  const width: number = narrowest(rule, tolerance);
  const curve: IAutoMovieStagedCurve = {
    kind: "place",
    width: 3,
    times: Float64Array.from(place.times),
    coefficients: Float64Array.from(level),
  };
  const metres: Float64Array = measureWay(curve);
  const known: Map<number, ISpot> = new Map();
  let left: number | null = null;
  let missed: number = 0;
  let sparse: boolean = false;
  const heightAt = (at: number): ISpot => {
    const [x, , z]: readonly number[] = readPart(place, 3, at);
    const [outer, ...inner]: readonly boolean[] = rings.map((ring) =>
      AutoMovieGeometryPlanarIntersectionOperations.pointInPlanarRing(
        { x: x!, y: z! },
        ring,
      ),
    );
    if (!outer || inner.some((one) => one))
      left = left === null ? at : Math.min(left, at);
    const spot: ISpot = known.get(at) ?? { at, height: read(x!, z!) };
    known.set(at, spot);
    return spot;
  };
  const above: number = readPart(place, 3, 0)[1]! - heightAt(0).height;

  const heights: { readonly times: number[]; readonly coefficients: number[] } = {
    times: [0],
    coefficients: [],
  };
  const borders: readonly number[] = [
    0,
    ...corners.filter((at) => at > 0 && at < 1),
    1,
  ];
  for (let run: number = 1; run < borders.length; ++run) {
    const [from, to]: readonly [number, number] = [
      borders[run - 1]!,
      borders[run]!,
    ];
    const pieces: readonly number[] = place.times.slice(0, -1).map((_, piece) => piece).filter(
      (piece) => place.times[piece]! >= from && place.times[piece]! < to,
    );
    const lengths: readonly number[] = pieces.map(
      (piece) => metres[piece + 1]! - metres[piece]!,
    );
    const divide = (each: number): readonly number[] => lengths.map((length) =>
      Math.max(1, Math.ceil(length / each)),
    );
    const total = (counts: readonly number[]): number => counts.reduce(
      (sum, count) => sum + count,
      0,
    );
    // As far apart as the places need to be when the narrowest form asks for too many of them.
    const coarse: number = (2 *
      lengths.reduce((sum, length) => sum + length, 0)) /
      MOST_KNOTS;
    const counts: readonly number[] = total(divide(width)) < MOST_KNOTS
      ? divide(width)
      : divide(coarse);
    const knots: readonly number[] = [
      ...pieces.flatMap((piece, index) => {
        const [at, next]: readonly [number, number] = [place.times[piece]!, place.times[piece + 1]!];
        return Array.from({ length: counts[index]! }, (_, part) => at + ((next - at) * part) / counts[index]!);
      }),
      to,
    ];
    sparse ||= total(divide(width)) >= MOST_KNOTS;
    let spots: readonly ISpot[] = knots.map(heightAt);
    for (;;) {
      const rounded: readonly (readonly number[])[] = roundPoints(spots.map((
        { at, height },
        index,
      ) =>
        ({ at, value: [height + above], slope: null, round: index === 0 || index === spots.length - 1 ? 0 : ROUND_SHARE * tolerance })));
      const part: IWayPart = fitSpline(
        spots.map(({ at }, index) => ({
          at,
          value: rounded[index]!,
          slope: null,
          bend: null,
          hard: false,
        })),
      );
      // No knot is added, so the pieces lie between the places in their order.
      const cubics: Float64Array = Float64Array.from(part.coefficients);
      const middles: readonly (ISpot & { readonly miss: number })[] = spots.slice(1).map(
        ({ at }, index) => {
          const spot: ISpot = heightAt((at + spots[index]!.at) / 2);
          return {
            ...spot,
            miss: Math.abs(
              AutoMovieGeometryCubicPieceOperations.cubicValue(cubics, 4 * index, spot.at - spots[index]!.at) - spot.height - above,
            ),
          };
        },
      );
      const added: readonly ISpot[] = middles.filter(
        ({ miss }) => miss > tolerance,
      );
      const full: boolean = spots.length + added.length > MOST_KNOTS;
      if (added.length > 0 && full) sparse = true;
      if (sparse)
        missed =
          middles.reduce((most, { miss }) => Math.max(most, miss), missed);
      if (added.length === 0 || full) {
        heights.times.push(...part.times.slice(1));
        heights.coefficients.push(...part.coefficients);
        break;
      }
      spots = [...spots, ...added].sort((a, b) => a.at - b.at);
    }
  }

  if (left !== null)
    findings.push(tellWay({
      kind: "missed",
      value: left,
      expected: "A way that stays on its ground",
      reason: `At ${left} of its parameter the way is outside of the ground or over a hole in it. It goes on over the heights that the rule of the ground gives there.`,
      fix: "Lead the way over the ground, or state its own rise.",
    }, ["course", "onto"]));
  if (sparse)
    findings.push(tellWay({
      kind: "range",
      value: tolerance,
      expected: `A ground that ${MOST_KNOTS} places describe`,
      reason: `The heights under this way need more than ${MOST_KNOTS} places for ${tolerance} m. Halfway between two of these the way misses them by up to ${missed} m.`,
      fix: "State a greater tolerance of distance, or a shorter way.",
    }, ["tolerance", "distance"]));

  // Every knot of the level way is one of the heights, so each of its pieces is only cut.
  const { restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const coefficients: Float64Array = new Float64Array(
    12 * (heights.times.length - 1),
  );
  let piece: number = 0;
  for (let part: number = 0; part < heights.times.length - 1; ++part) {
    const at: number = heights.times[part]!;
    while (piece < place.times.length - 2 && place.times[piece +
      1]! <= at)
      ++piece;
    for (const c of [0, 2])
      restartCubicPiece(coefficients, 12 * part + 4 * c, curve.coefficients, 12 * piece + 4 * c, at - place.times[piece]!);
    coefficients.set(
      heights.coefficients.slice(4 * part, 4 * part + 4),
      12 * part + 4,
    );
  }
  return { times: heights.times, coefficients: [...coefficients] };
}

/** One place over the ground. */
interface ISpot {
  readonly at: number;
  readonly height: number;
}

/** Metres below which a ground has no form that is higher than the tolerance. */
function narrowest(rule: IAutoMovieHeightRule, tolerance: number): number {
  switch (rule.kind) {
    case "constant":
    case "plane":
      return Infinity;
    case "heightfield":
      return Math.min(rule.spacingX, rule.spacingZ) / 2;
    case "graded": {
      const edges: readonly number[] = rule.beds.flatMap(({ polygon }) =>
        polygon.map((corner, index) => {
          const next = polygon[(index + 1) % polygon.length]!;
          return Math.sqrt((next.x - corner.x) ** 2 + (next.z - corner.z) ** 2);
        }),
      );
      const { relief } = rule;
      let cell: number = Infinity;
      if (relief.kind === "noise")
        for (
          let octave: number = 0;
          octave < relief.octaves &&
            relief.amplitude * AutoMovieGeometryMath.pow(relief.roughness, octave) > tolerance;
          ++octave
        )
          cell = relief.wavelength / AutoMovieGeometryMath.pow(2, octave);
      return Math.min(cell, ...edges) / 2;
    }
  }
}
