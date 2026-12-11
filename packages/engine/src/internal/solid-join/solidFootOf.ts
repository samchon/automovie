import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidFoot,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { solidDomainContains } from "../solid-trace/solidDomainContains";
import { solidDomainJet } from "../solid-trace/solidDomainJet";
import { SOLID_FOOT_STEPS } from "./SOLID_FOOT_STEPS";

export function solidFootOf(
  surface: IAutoMovieSolidSurface,
  q: Readonly<AutoMovieVector3Tuple>,
  guess: readonly [number, number],
  tolerance: number,
): IAutoMovieSolidFoot.IFoot | null {
  let u: number = guess[0];
  let v: number = guess[1];

  for (let step: number = 0; step < SOLID_FOOT_STEPS; step++) {
    const j: IAutoMovieSolidSurface.IJet | null =
      solidDomainJet(surface, u, v).value;
    if (j === null) return null;
    const r: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(j.p, q);
    const lu: number = AutoMovieEngineSolidVector.norm(j.u);
    const lv: number = AutoMovieEngineSolidVector.norm(j.v);
    if (lu <= 0 || lv <= 0) return null;
    const gu: number = AutoMovieEngineSolidVector.dot(r, j.u);
    const gv: number = AutoMovieEngineSolidVector.dot(r, j.v);
    if (Math.abs(gu) / lu <= tolerance && Math.abs(gv) / lv <= tolerance)
      return { u, v, point: j.p, distance: AutoMovieEngineSolidVector.norm(r) };

    // Newton on the full Hessian where it is positive definite, otherwise
    // Gauss-Newton on the first fundamental form.
    const E: number = AutoMovieEngineSolidVector.dot(j.u, j.u);
    const F: number = AutoMovieEngineSolidVector.dot(j.u, j.v);
    const G: number = AutoMovieEngineSolidVector.dot(j.v, j.v);
    let a: number = E + AutoMovieEngineSolidVector.dot(r, j.uu);
    let b: number = F + AutoMovieEngineSolidVector.dot(r, j.uv);
    let d: number = G + AutoMovieEngineSolidVector.dot(r, j.vv);
    if (a <= 0 || a * d - b * b <= 0) {
      a = E;
      b = F;
      d = G;
    }
    const delta: [number, number] | null = AutoMovieEngineSolidVector.solve2(
      a,
      b,
      b,
      d,
      [-gu, -gv],
    );
    if (delta === null) return null;

    // Bound the step: its world length under the first fundamental form at
    // most the current distance.
    const length: number = Math.sqrt(
      Math.max(
        0,
        E * delta[0] ** 2 + 2 * F * delta[0] * delta[1] + G * delta[1] ** 2,
      ),
    );
    const bound: number = Math.max(
      AutoMovieEngineSolidVector.norm(r),
      tolerance,
    );
    let k: number = length > bound && length > 0 ? bound / length : 1;
    let trial: number = 0;
    while (
      !solidDomainContains(surface, u + k * delta[0]) &&
      trial++ < 20
    )
      k /= 2;
    if (!solidDomainContains(surface, u + k * delta[0])) return null;
    u += k * delta[0];
    v += k * delta[1];
  }
  return null;
}
