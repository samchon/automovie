import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { RateBound } from "../mass-movement/RateBound";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IFrameRates } from "./IFrameRates";
import type { ILandingBegin } from "./ILandingBegin";
import type { ILandingSolid } from "./ILandingSolid";
import { SETTLED } from "./SETTLED";
import { axesVariation } from "./axesVariation";
import { landingVariation } from "./landingVariation";
import { multiplyVariation } from "./multiplyVariation";
import { passesBox } from "./passesBox";
import { unitVariation } from "./unitVariation";

/** A solid that the line can meet, with its link at the begin of the part. */
interface ILanding extends ILandingSolid {
  readonly at: IAutoMovieRigidTransform;
  readonly rates: IFrameRates;
}

/**
 * Bound the rates of a frame that is laid along a line onto the first surface that the line meets.
 *
 * It follows one law while the line ends on the same face, the start has not gone through that face and no
 * other solid comes before it. The first two hold while the ways of both ends stay below their margins, which
 * {@link landingVariation} tells. The third holds while a direction parts the line from each other solid. Its
 * +Y is the normal of the face, and its +Z the part of the start's +Z along the face, at unit length.
 *
 * @param line The line at the begin of the part, with the bounds of its start.
 * @param solids Every solid that the line can meet.
 * @returns `null` where the first surface is not settled at the begin or has no bound, and `shorter` where it
 *   may change over the part.
 */
export function boundProjected(line: ILandingBegin, solids: readonly ILanding[]): RateBound {
  const { addScaled, dot, length: lengthOf } = AutoMovieGeometryVector3;
  const { start, from, along, sunk, met, normal, seconds } = line;
  let own: ILanding | undefined;
  let laid: Exclude<ReturnType<typeof landingVariation>, null | "shorter"> | undefined;
  for (const one of solids) {
    const found: ReturnType<typeof landingVariation> = landingVariation(one.solid, line, one);
    if (found === "shorter") return found;
    if (found === null) continue;
    own = one;
    laid = found;
    break;
  }
  if (own === undefined || laid === undefined) return null;

  const { length, normal: up } = laid;
  const place: Float64Array = from.place.map((rate: number, order: number): number => rate + length[order]!);
  place[0] = lengthOf(met) + seconds * place[1]!;
  // A start that has sunk in counts from before it did.
  const ends = [
    { place: addScaled(start.position, along, -sunk), speed: from.place[1]! },
    { place: met, speed: place[1]! },
  ];
  // The normal of a plane turns as its link does, and that of a round face has a bound of its own.
  const isPlane: boolean = up === own.rates.turn;
  let isShorter: boolean = false;
  for (const one of solids) {
    if (one === own) continue;
    const found: ReturnType<typeof passesBox> = passesBox(
      one.box, one, ends, normal, isPlane && one.link === own.link, seconds,
    );
    if (found === null) return null;
    isShorter ||= found === "shorter";
  }
  if (isShorter) return "shorter";

  const ahead: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(start.rotation, { x: 0, y: 0, z: 1 });
  const front: number = lengthOf(addScaled(ahead, normal, -dot(normal, ahead)));
  // The landing point has already been enclosed independently of the
  // projected heading. A vanishing heading cannot certify the axes.
  const widen = (rate: number): number => (1 + BOUND_ROUNDING) * rate;
  const position = place.map(widen);
  if (front <= SETTLED)
    return { place: position, turn: Float64Array.of(1, Infinity, Infinity, Infinity, Infinity) };
  const leans: Float64Array = multiplyVariation(up, multiplyVariation(up, from.turn));
  const fronts: Float64Array = from.turn.map((rate: number, order: number): number => rate + leans[order]!);
  const least: number = front - seconds * fronts[1]!;
  if (least <= SETTLED)
    return { place: position, turn: Float64Array.of(1, Infinity, Infinity, Infinity, Infinity) };
  return {
    place: position,
    turn: axesVariation(up, unitVariation(fronts, least)).map(widen),
  };
}
