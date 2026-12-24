import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieStagedCurve,
  IAutoMovieVector3 as Vector,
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
  span: Pick<IMassSpan, "begin" | "end">,
  at: number,
  turn: ILevelFrame = WORLD,
): Pick<AutoMovieKinematicsMassSupport.IContact, "share" | "force" | "slides" | "passes"> {
  const direct = (curve: IAutoMovieStagedCurve): Vector => {
    const { x, y, z }: ILevelPolynomials = cutLevelCurve(curve, span, turn);
    return V.normalize({
      x: readPolynomial(x, at),
      y: readPolynomial(y, at),
      z: readPolynomial(z, at),
    });
  };
  const read = (curve: IAutoMovieStagedCurve): number => readPolynomial(
    cutCurveNumbers(curve, span)[0]!,
    at,
  );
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
