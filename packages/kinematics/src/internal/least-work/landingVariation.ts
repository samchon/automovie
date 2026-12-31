import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameRates } from "./IFrameRates";
import type { ILandingBegin } from "./ILandingBegin";
import type { ILandingFace } from "./ILandingFace";
import { SETTLED } from "./SETTLED";
import { findLandingFace } from "./findLandingFace";
import { multiplyVariation } from "./multiplyVariation";
import { pointSpeed } from "./pointSpeed";
import { reciprocalVariation } from "./reciprocalVariation";
import { rootVariation } from "./rootVariation";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Bound where a line ends on one face of a solid, as long as it surely ends there.
 *
 * On a plane the length of the line is the height of its start over the plane by the fall of the line. On a ball
 * or around an axis it is a root of a quadratic. Both laws go on beyond the rim of the face, so they bound the
 * end of the line first. The end then stays on the face while its way in the axes of the link is shorter than
 * the margin to the rim. A solid is convex wherever it has such a face, so a line that goes in there meets
 * nothing of it before.
 *
 * @param link Where the link of the solid is at the begin, and its bounds.
 * @returns The bounds of the length of the line and of the normal. `null` where the line does not go in through
 *   such a face at the begin, and `shorter` where it may leave the face.
 */
export function landingVariation(
  solid: IAutoMovieRigSolid,
  line: ILandingBegin,
  link: { readonly at: IAutoMovieRigidTransform; readonly rates: IFrameRates },
): { readonly length: Float64Array; readonly normal: Float64Array } | "shorter" | null {
  const { addScaled, distance: apart, dot, subtract } = AutoMovieGeometryVector3;
  const { start, from, along, sunk, met, normal, seconds } = line;
  const against: number = -dot(normal, along);
  if (against <= SETTLED) return null;

  const at: IAutoMovieRigidTransform = solid.kind === "terrain"
    ? link.at
    : AutoMovieGeometryRigidTransform.prepareCompose(link.at)(solid.transform);
  const back = (one: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(at.rotation), one);
  const beyond: IAutoMovieVector3 = addScaled(met, along, sunk);
  const face: ILandingFace | null = findLandingFace(
    solid,
    back(subtract(met, at.position)),
    back(normal),
    back(subtract(beyond, at.position)),
  );
  if (face === null || face.margin <= 0) return null;

  const { turn }: IFrameRates = link.rates;
  const away: number = apart(met, link.at.position);
  const reached: number = dot(subtract(met, start.position), along);
  const laid: ILaid | "shorter" | null = face.round === undefined ? onPlane() : around(face.round);
  if (laid === null || laid === "shorter") return laid;

  const { length } = laid;
  length[0] = Math.abs(reached) + seconds * length[1]!;
  const least: number = reached - seconds * length[1]!;
  if (least <= -sunk) return reached <= -sunk ? null : "shorter";
  // The end moves with the start and by the change of the length.
  const speed: number = from.place[1]! + length[1]!;
  if (seconds * pointSpeed(speed, link.rates, away, seconds) >= face.margin) return "shorter";
  // A start that has sunk in has to stay inside, or the line would have passed through already.
  if (least <= 0) {
    const inside: number = pointSpeed(speed, link.rates, apart(beyond, link.at.position), seconds);
    if (face.inner <= 0 || laid.leaves <= 0) return null;
    if (seconds * inside >= face.inner || seconds * length[1]! >= laid.leaves) return "shorter";
  }
  return { length, normal: laid.normal };

  /** The rates of the way from the start of the line to a point that is fixed in the link. */
  function wayOf(size: number, arm: number): Float64Array {
    const way: Float64Array = from.place.map(
      (rate: number, order: number): number => rate + link.rates.place[order]! + arm * turn[order]!,
    );
    way[0] = size + seconds * way[1]!;
    return way;
  }

  function onPlane(): ILaid | "shorter" {
    const least: number = against - seconds * turn[1]!;
    if (least <= SETTLED) return "shorter";
    return {
      length: multiplyVariation(
        multiplyVariation(turn, wayOf(Math.abs(reached), away)),
        reciprocalVariation(turn, least),
      ),
      normal: turn,
      leaves: Infinity,
    };
  }

  function around(
    { centre, radius, axis }: NonNullable<ILandingFace["round"]>,
  ): ILaid | "shorter" | null {
    const middle: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(at)(centre);
    const arm: number = apart(middle, link.at.position);
    const own: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(at.rotation, UP);
    const { cross, length: lengthOf } = AutoMovieGeometryVector3;
    const offset: IAutoMovieVector3 = subtract(start.position, middle);
    const way: Float64Array = wayOf(lengthOf(offset), arm);
    // Square to the axis the direction of the line has the length of its product with the axis.
    const beside: IAutoMovieVector3 = axis ? cross(along, own) : along;
    const wide: number = axis ? dot(beside, beside) : 1;
    const widths: Float64Array = axis ? multiplyVariation(turn, turn) : Float64Array.of(1, 0, 0, 0, 0);
    const narrow: number = wide - seconds * widths[1]!;
    if (wide <= SETTLED) return null;
    if (narrow <= SETTLED) return "shorter";

    // How far the line passes beside the centre leaves the half of the chord under a root.
    const passes: number = axis ? Math.abs(dot(offset, beside)) : lengthOf(cross(offset, along));
    const passing: Float64Array = axis ? multiplyVariation(way, turn) : way.slice();
    passing[0] = passes + seconds * passing[1]!;
    const square: number = radius * radius * wide - passes * passes;
    const squares: Float64Array = multiplyVariation(passing, passing).map(
      (rate: number, order: number): number => rate + radius * radius * widths[order]!,
    );
    const root: number = Math.sqrt(Math.max(0, square));
    const lowest: number = square - seconds * squares[1]!;
    if (root <= SETTLED * radius) return null;
    if (lowest <= SETTLED * SETTLED * radius * radius) return "shorter";
    const roots: Float64Array = rootVariation(squares, Math.sqrt(lowest));

    const spun = (rates: Float64Array): Float64Array =>
      axis ? multiplyVariation(multiplyVariation(rates, turn), turn) : new Float64Array(5);
    const turnedWay: Float64Array = spun(way);
    const length: Float64Array = multiplyVariation(
      way.map((rate: number, order: number): number => rate + turnedWay[order]! + roots[order]!),
      reciprocalVariation(widths, narrow),
    );
    // The normal is the way from the axis to the end of the line, by the radius.
    const end: Float64Array = way.map((rate: number, order: number): number => rate + length[order]!);
    end[0] = apart(met, middle) + seconds * end[1]!;
    const turnedEnd: Float64Array = spun(end);
    return {
      length,
      normal: end.map((rate: number, order: number): number =>
        order === 0 ? 1 : (rate + turnedEnd[order]!) / radius),
      leaves: reached + (2 * root) / wide,
    };
  }
}

/** Bounds of a line over a part in which it follows one law. */
interface ILaid {
  readonly length: Float64Array;
  readonly normal: Float64Array;

  /** Metres along the line at which it leaves a round solid at the begin. */
  readonly leaves: number;
}
