import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassForces } from "./IMassForces";
import type { IMassSpan } from "./IMassSpan";
import { addPolynomials as add } from "./addPolynomials";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial } from "./derivePolynomial";
import { multiplyPolynomials as multiply } from "./multiplyPolynomials";

const NONE: ILevelPolynomials = { x: [0], y: [0], z: [0] };

/**
 * Sum what acts on the mass of a group from outside over one span.
 *
 * A force `F` at the point `p` has the moment `p x F`, and the contacts give the change
 * `H'` of the inner momentum less all moments. Along the level direction `l` the part of
 * a moment `M` that counts is that about `l x y`, which is `M_z` for x and `-M_x` for z.
 */
export function sumMassForces(
  { phases, turn, set }: ILevelGroup,
  span: IMassSpan,
): IMassForces {
  const { applied, inner } = phases[span.phase]!.source;
  let all: ILevelPolynomials = NONE;
  let away: ILevelPolynomials = NONE;
  let about: Pick<ILevelPolynomials, "x" | "z"> = NONE;
  for (const { force, moment, at } of applied) {
    const own: ILevelPolynomials = cutLevelCurve(force, span, turn);
    all = sum(all, own);
    if (at) {
      const place: ILevelPolynomials = cutLevelCurve(at, span, turn, set);
      away = sum(away, own);
      about = {
        x: add(add(about.x, multiply(place.y, own.x)), multiply(place.x, own.y), -1),
        z: add(add(about.z, multiply(place.y, own.z)), multiply(place.z, own.y), -1),
      };
    }
    if (moment) {
      const turned: ILevelPolynomials = cutLevelCurve(moment, span, turn);
      about = { x: add(about.x, turned.z, -1), z: add(about.z, turned.x) };
    }
  }
  if (inner) {
    const kept: ILevelPolynomials = cutLevelCurve(inner, span, turn);
    about =
      { x: add(about.x, derivePolynomial(kept.z)), z: add(about.z, derivePolynomial(kept.x), -1) };
  }
  return { all, away, about };
}

function sum(a: ILevelPolynomials, b: ILevelPolynomials): ILevelPolynomials {
  return { x: add(a.x, b.x), y: add(a.y, b.y), z: add(a.z, b.z) };
}
