import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSeedTrace,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidDomain } from "../../geometry/AutoMovieEngineSolidDomain";
import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { CONSTRUCTION_SEEDS_STEPS } from "./CONSTRUCTION_SEEDS_STEPS";
import { CREATE_CONSTRUCTION_SEEDS_BACKTRACKINGS } from "./CREATE_CONSTRUCTION_SEEDS_BACKTRACKINGS";
import { CREATE_CONSTRUCTION_SEEDS_DECREASE } from "./CREATE_CONSTRUCTION_SEEDS_DECREASE";
import { emitConstructionSeedTrace } from "./emitConstructionSeedTrace";

/**
 * Solve the meeting by Armijo-Newton on the residual P(s,phase)-H(y,theta).
 *
 * The exact Newton direction makes the directional derivative of |F|^2/2
 * equal -|F|^2, so the test gapTrial <= gap_sqrt(1-2_c*alpha) avoids
 * squaring mm residuals. Alpha halves per
 * https://petsc.org/release/manualpages/SNES/SNESLINESEARCHBT/. Forty updates
 * of twenty trials are work limits, not a convergence certificate.
 */
export function createConstructionSeedsMeet(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidSurface,
  phase: number,
  x0: AutoMovieVector3Tuple,
  tolerance: number,
  trace?: IAutoMovieConstructionSeedTrace.Sink,
): AutoMovieVector3Tuple | null {
  let x: AutoMovieVector3Tuple = [...x0];
  const p0: IAutoMovieSolidSurface.IJet | null =
    AutoMovieEngineSolidDomain.jet(part, x[0], phase).value;
  const h0: IAutoMovieSolidSurface.IJet | null =
    AutoMovieEngineSolidDomain.jet(host, x[1], x[2]).value;
  if (p0 === null || h0 === null) {
    if (trace !== undefined)
      emitConstructionSeedTrace(trace, {
        kind: "meet-end",
        phase,
        start: x0[0],
        chart: x,
        gap: null,
        iteration: 0,
        reason: "unavailable-jet",
      });
    return null;
  }
  let p: IAutoMovieSolidSurface.IJet = p0;
  let h: IAutoMovieSolidSurface.IJet = h0;
  let f: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(p.p, h.p);
  let gap: number = AutoMovieEngineSolidVector.norm(f);
  for (let k: number = 0; k < CONSTRUCTION_SEEDS_STEPS; k++) {
    if (gap <= tolerance) {
      if (trace !== undefined)
        emitConstructionSeedTrace(trace, {
          kind: "meet-end",
          phase,
          start: x0[0],
          chart: x,
          gap,
          iteration: k,
          reason: "converged",
        });
      return x;
    }
    const dx: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.solve3(
      p.u,
      AutoMovieEngineSolidVector.scale(h.u, -1),
      AutoMovieEngineSolidVector.scale(h.v, -1),
      AutoMovieEngineSolidVector.scale(f, -1),
    );
    if (dx === null) {
      if (trace !== undefined)
        emitConstructionSeedTrace(trace, {
          kind: "meet-end",
          phase,
          start: x0[0],
          chart: x,
          gap,
          iteration: k,
          reason: "singular-step",
        });
      return null;
    }
    let weight: number = 1;
    let moved: boolean = false;
    for (let trial: number = 0; trial < CREATE_CONSTRUCTION_SEEDS_BACKTRACKINGS; trial++, weight /= 2) {
      const next: AutoMovieVector3Tuple = [
        x[0] + weight * dx[0],
        x[1] + weight * dx[1],
        x[2] + weight * dx[2],
      ];
      const partJet: IAutoMovieSolidSurface.IJet | null =
        AutoMovieEngineSolidDomain.jet(part, next[0], phase).value;
      const hostJet: IAutoMovieSolidSurface.IJet | null =
        AutoMovieEngineSolidDomain.jet(host, next[1], next[2]).value;
      if (partJet === null || hostJet === null) continue;
      const residual: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        partJet.p,
        hostJet.p,
      );
      const distance: number = AutoMovieEngineSolidVector.norm(residual);
      if (distance > gap * Math.sqrt(1 - 2 * CREATE_CONSTRUCTION_SEEDS_DECREASE * weight)) continue;
      x = next;
      p = partJet;
      h = hostJet;
      f = residual;
      gap = distance;
      moved = true;
      if (trace !== undefined)
        emitConstructionSeedTrace(trace, {
          kind: "iteration",
          phase,
          start: x0[0],
          chart: x,
          gap,
          iteration: k + 1,
          reason: "accepted-step",
        });
      break;
    }
    if (!moved) {
      if (trace !== undefined)
        emitConstructionSeedTrace(trace, {
          kind: "meet-end",
          phase,
          start: x0[0],
          chart: x,
          gap,
          iteration: k,
          reason: "armijo-exhausted",
        });
      return null;
    }
  }
  if (trace !== undefined)
    emitConstructionSeedTrace(trace, {
      kind: "meet-end",
      phase,
      start: x0[0],
      chart: x,
      gap,
      iteration: CONSTRUCTION_SEEDS_STEPS,
      reason: gap <= tolerance ? "converged" : "updates-exhausted",
    });
  return gap <= tolerance ? x : null;
}
