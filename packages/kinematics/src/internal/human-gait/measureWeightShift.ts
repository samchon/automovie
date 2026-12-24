import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitBody } from "./IGaitBody";
import type { IGaitRoot } from "./IGaitRoot";
import type { IPressureSpan } from "./IPressureSpan";

/**
 * Measure how long both feet must bear before the first step and after the
 * last.
 *
 * A resting body leaves its place only by moving its pressure off its middle,
 * and the pressure stays on the soles: half a sole's length along the heading,
 * and half the stance's width with half a sole's breadth across it. Held there
 * at `r`, the capture point `x + v / w` leaves rest as `r (e^(w t) - 1)`. The
 * first single support needs it at `s`, so the shift takes
 * `ln(1 + s / r) / w`. The same law read backward in time stops the body.
 *
 * Inputs `s` come from the pressure of the steps between. The capture point is
 * followed backward from the end and its mirror, `x - v / w`, forward from the
 * start, the directions in which each decays (Englsberger, Ott and
 * Albu-Schaeffer 2015). A flight counts as an even move of the pressure.
 *
 * @param props.spans The pressure from the first leave to the last landing.
 * @param props.first The root at rest before them.
 * @param props.last The root at rest after them.
 * @returns Seconds before the first leave and after the last landing.
 */
export function measureWeightShift(props: {
  spans: readonly IPressureSpan[];
  body: IGaitBody;
  first: IGaitRoot;
  last: IGaitRoot;
}): { first: number; last: number } {
  const { spans, body, first, last } = props;
  const frequency: number = Math.sqrt(Gravity.STANDARD / body.centreHeight);
  // Carry a capture point across a span to the end at which it decays.
  function decay(
    point: IAutoMovieVector3,
    origin: IAutoMovieVector3,
    target: IAutoMovieVector3,
    seconds: number,
  ): IAutoMovieVector3 {
    const lead: IAutoMovieVector3 = V.scale(
      V.subtract(origin, target),
      1 / (seconds * frequency),
    );
    const rest: IAutoMovieVector3 = V.subtract(V.subtract(point, origin), lead);
    return V.add(
      V.add(target, lead),
      V.scale(rest, Math.exp(-frequency * seconds)),
    );
  }
  const ahead: IAutoMovieVector3 = spans.reduceRight(
    (point: IAutoMovieVector3, span: IPressureSpan): IAutoMovieVector3 =>
      decay(point, span.to, span.from, span.end - span.start),
    last.position,
  );
  const behind: IAutoMovieVector3 = spans.reduce(
    (point: IAutoMovieVector3, span: IPressureSpan): IAutoMovieVector3 =>
      decay(point, span.from, span.to, span.end - span.start),
    first.position,
  );

  function shift(root: IGaitRoot, point: IAutoMovieVector3): number {
    const lead: IAutoMovieVector3 = Q.rotateVector(
      Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-root.heading),
      V.subtract(point, root.position),
    );
    return Math.log(1 + Math.max(
      Math.abs(lead.z) / (body.soleLength / 2),
      Math.abs(lead.x) / ((body.spacing + body.soleBreadth) / 2),
    )) / frequency;
  }
  return { first: shift(first, ahead), last: shift(last, behind) };
}
