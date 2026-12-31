import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactCurves } from "./IContactCurves";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassSpan } from "./IMassSpan";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { cutLevelCurve } from "./cutLevelCurve";
import { findSlide } from "./findSlide";
import { readPolynomial } from "./readPolynomial";

const WORLD: ILevelFrame = {
  enter: (vector) => vector,
  leave: (vector) => vector,
};

/**
 * Read what is stated and known of the force of a contact at one second of a span.
 *
 * Friction in motion decides the whole force along the plane, so nothing that an axle passes on
 * bounds it beside.
 *
 * @param at Seconds since the begin of the span, which lies within one piece of each curve.
 * @param turn Turns directions into the axes of the answer. Absent, they stay those of the world.
 */
export function readContactForces(
  { share, force, load, slid, passed }: Pick<IAutoMovieResolvedContact, "share" | "force"> & IContactCurves,
  span: IMassSpan,
  at: number,
  turn: ILevelFrame = WORLD,
): Pick<AutoMovieKinematicsMassSupport.IContact, "share" | "force" | "slides" | "passes"> {
  // At a cut evaluate the requested limit directly. Restarting every
  // polynomial also risks losing the side of a repeated terminal value.
  const instant: boolean = span.begin === span.end && at === 0;
  let values: Float64Array | undefined;
  const sample = (curve: IAutoMovieStagedCurve): Float64Array => {
    values ??= new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, span.begin, span.side ?? "right", values);
    return values;
  };
  const direct = (curve: IAutoMovieStagedCurve): IAutoMovieVector3 => {
    if (instant) {
      const one = sample(curve);
      return AutoMovieGeometryVector3.normalize(turn.enter({ x: one[0]!, y: one[1]!, z: one[2]! }));
    }
    const { x, y, z }: ILevelPolynomials = cutLevelCurve(curve, span, turn);
    return AutoMovieGeometryVector3.normalize({
      x: readPolynomial(x, at),
      y: readPolynomial(y, at),
      z: readPolynomial(z, at),
    });
  };
  const read = (curve: IAutoMovieStagedCurve): number => instant
    ? sample(curve)[0]!
    : readPolynomial(cutCurveNumbers(curve, span)[0]!, at);
  const stated: number | null = load && read(load);
  const slide: AutoMovieKinematicsMassMovement.ISlide | undefined = findSlide(
    slid,
    span,
  );
  return {
    share: share === null ? null : (stated ?? share), force: force === null ? null : (stated ?? force),
    ...(slide ? { slides: { against: direct(slide.against), friction: slide.friction } }
      : passed ? { passes: { along: direct(passed.along), least: passed.least ? read(passed.least) : -Infinity, most: passed.most ? read(passed.most) : Infinity } } : {}),
  };
}
