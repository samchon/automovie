import {
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadLipContact,
  IAutoMovieViewAxisJet,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";

/**
 * Turn the lip root into the cheek through the measured commissure.
 *
 * At the mouth width the section apex lies on the cheek tangent plane,
 * half a chord above or below the shared commissure. Both poles remain
 * inside the cheek. The hidden continuation retreats by one relief radius
 * over the inset (ESTIMATE). Quintic Hermite interpolation matches the
 * original centre and rotation through second order at the inner end.
 */
export function humanHeadLipCorner(
  inner: IAutoMovieViewAxisJet.IJet,
  contact: IAutoMovieHumanHeadLipContact.IContact,
  start: number,
  end: number,
  radius: number,
  inset: number,
  offset: number,
): (s: number) => IAutoMovieViewAxisJet.IJet {
  const sign: number = Math.sign(end);
  const span: number = Math.abs(end - start);
  const corner = contact.section(end, 0, sign, null).frame;
  const rest = contact.at(end);
  if (rest.forwardJet === null)
    throw new Error("Lip corner needs a regular cheek tangent");
  const slopeX: number = rest.forwardJet[0];
  function spanOf(
    a: number, first: number, second: number, b: number, slope: number,
  ): IAutoMovieViewOutline.IOutline {
    const knots: IAutoMovieViewPart.IKnot[] = [
      {
        site: "root",
        station: start,
        value: a,
        jet: { first: first * span, second: second * span * span },
      },
      {
        site: "cheilion",
        station: end,
        value: b,
        jet: { first: slope * span, second: 0 },
      },
    ];
    const result = AutoMovieGeometryViewOutline.create({
      knots: sign > 0 ? knots : knots.reverse(),
    });
    if (!result.success) throw new Error(humanResultReason(result));
    return result.value;
  }
  function origin(i: 0 | 1): IAutoMovieViewOutline.IOutline {
    return spanOf(
      inner.value.origin[i],
      inner.first.origin[i],
      inner.second.origin[i],
      corner.origin[i] + offset * corner.u[i] - radius * corner.v[i],
      (i === 0 ? slopeX : 0) - sign * radius * corner.v[i] / inset,
    );
  }
  const x = origin(0);
  const y = origin(1);
  const u = inner.value.u;
  const angle = spanOf(
    Math.atan2(u[0], u[1]),
    inner.first.u[0] * u[1] - inner.first.u[1] * u[0],
    inner.second.u[0] * u[1] - inner.second.u[1] * u[0],
    Math.atan2(corner.u[0], corner.u[1]),
    0,
  );
  return (s: number): IAutoMovieViewAxisJet.IJet => {
    function read(
      curve: IAutoMovieViewOutline.IOutline,
    ): [number, number, number] {
      const result = AutoMovieGeometryViewOutlineRead.at(curve, s);
      if (!result.success) throw new Error(humanResultReason(result));
      return [result.value.value, ...result.value.parameterJet];
    }
    const [a, da, dda] = read(angle);
    const [p, dp, ddp] = read(x);
    const [q, dq, ddq] = read(y);
    const b: number = Math.sin(a);
    const c: number = Math.cos(a);
    const db: number = c * da;
    const dc: number = -b * da;
    const ddb: number = c * dda + dc * da;
    const ddc: number = -b * dda - db * da;
    return {
      value: { origin: [p, q, s], u: [b, c, 0], v: [c, -b, 0] },
      first: { origin: [dp, dq, 1], u: [db, dc, 0], v: [dc, -db, 0] },
      second: { origin: [ddp, ddq, 0], u: [ddb, ddc, 0], v: [ddc, -ddb, 0] },
    };
  };
}
