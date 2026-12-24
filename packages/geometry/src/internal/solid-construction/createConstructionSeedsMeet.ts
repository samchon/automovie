import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSeedTrace,
} from "../../geometry/construction/IAutoMovieConstructionSeedTrace";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import { CONSTRUCTION_SEEDS_STEPS } from "./CONSTRUCTION_SEEDS_STEPS";
import { CREATE_CONSTRUCTION_SEEDS_BACKTRACKINGS } from "./CREATE_CONSTRUCTION_SEEDS_BACKTRACKINGS";
import { CREATE_CONSTRUCTION_SEEDS_DECREASE } from "./CREATE_CONSTRUCTION_SEEDS_DECREASE";
import { emitConstructionSeedTrace } from "./emitConstructionSeedTrace";

const solidDomainContains = AutoMovieGeometrySolidTraceOperations.solidDomainContains;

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
  initialPartJet?: ISolidSurfaceJet1,
  initialHostJet?: ISolidSurfaceJet1,
): IAutoMovieResult<AutoMovieVector3Tuple | null, IAutoMovieGeometryError, null> {
  let x: AutoMovieVector3Tuple = [...x0];
  const initialPart: ReturnType<typeof solidDomainJet1> =
    initialPartJet !== undefined
      ? { success: true, value: initialPartJet }
      : solidDomainJet1(part, x[0], phase);
  const initialHost: ReturnType<typeof solidDomainJet1> =
    initialHostJet !== undefined
      ? { success: true, value: initialHostJet }
      : solidDomainJet1(host, x[1], x[2]);
  if (initialPart.value === null || initialHost.value === null) {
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
    return !initialPart.success
      ? initialPart
      : !initialHost.success
        ? initialHost
        : { success: true, value: null };
  }
  let p: ISolidSurfaceJet1 = initialPart.value;
  let h: ISolidSurfaceJet1 = initialHost.value;
  const f: AutoMovieVector3Tuple = [
    p.p[0] - h.p[0],
    p.p[1] - h.p[1],
    p.p[2] - h.p[2],
  ];
  let gap: number = AutoMovieGeometrySolidVector.norm(f);
  const negHu: AutoMovieVector3Tuple = [0, 0, 0];
  const negHv: AutoMovieVector3Tuple = [0, 0, 0];
  const negF: AutoMovieVector3Tuple = [0, 0, 0];
  const residual: AutoMovieVector3Tuple = [0, 0, 0];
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
      return { success: true, value: x };
    }
    negHu[0] = -h.u[0];
    negHu[1] = -h.u[1];
    negHu[2] = -h.u[2];
    negHv[0] = -h.v[0];
    negHv[1] = -h.v[1];
    negHv[2] = -h.v[2];
    negF[0] = -f[0];
    negF[1] = -f[1];
    negF[2] = -f[2];
    const dx: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.solve3(
      p.u,
      negHu,
      negHv,
      negF,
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
      return { success: true, value: null };
    }
    let weight: number = 1;
    let moved: boolean = false;
    let failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null = null;
    const partPoint: IAutoMovieSolidSurface["point"] | undefined = part.point;
    const hostPoint: IAutoMovieSolidSurface["point"] | undefined = host.point;
    for (
      let trial: number = 0;
      trial < CREATE_CONSTRUCTION_SEEDS_BACKTRACKINGS;
      trial++, weight /= 2
    ) {
      const nextU: number = x[0] + weight * dx[0];
      const nextY: number = x[1] + weight * dx[1];
      const nextTheta: number = x[2] + weight * dx[2];
      // Domain rejection is pure scalar; check both surfaces before any evaluation.
      if (
        !solidDomainContains(part, nextU) ||
        !solidDomainContains(host, nextY)
      )
        continue;
      let partPos: AutoMovieVector3Tuple;
      let acceptedPartJet: ISolidSurfaceJet1 | null = null;
      if (partPoint !== undefined) {
        const partRead: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =
          partPoint(nextU, phase);
        if (!partRead.success) {
          failure ??= partRead;
          continue;
        }
        partPos = partRead.value;
      } else {
        const partRead: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
          part,
          nextU,
          phase,
        );
        if (!partRead.success) {
          failure ??= partRead;
          continue;
        }
        if (partRead.value === null) continue;
        acceptedPartJet = partRead.value;
        partPos = acceptedPartJet.p;
      }
      let hostPos: AutoMovieVector3Tuple;
      let acceptedHostJet: ISolidSurfaceJet1 | null = null;
      if (hostPoint !== undefined) {
        const hostRead: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =
          hostPoint(nextY, nextTheta);
        if (!hostRead.success) {
          failure ??= hostRead;
          continue;
        }
        hostPos = hostRead.value;
      } else {
        const hostRead: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
          host,
          nextY,
          nextTheta,
        );
        if (!hostRead.success) {
          failure ??= hostRead;
          continue;
        }
        if (hostRead.value === null) continue;
        acceptedHostJet = hostRead.value;
        hostPos = acceptedHostJet.p;
      }
      residual[0] = partPos[0] - hostPos[0];
      residual[1] = partPos[1] - hostPos[1];
      residual[2] = partPos[2] - hostPos[2];
      const distance: number = AutoMovieGeometrySolidVector.norm(residual);
      if (
        distance >
        gap * Math.sqrt(1 - 2 * CREATE_CONSTRUCTION_SEEDS_DECREASE * weight)
      )
        continue;
      const next: AutoMovieVector3Tuple = [nextU, nextY, nextTheta];
      // Only compute D1 tangents once an Armijo step is accepted and needs another Newton step.
      if (distance <= tolerance) {
        x = next;
        f[0] = residual[0];
        f[1] = residual[1];
        f[2] = residual[2];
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
      if (acceptedPartJet === null) {
        const partRead: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
          part,
          nextU,
          phase,
        );
        if (!partRead.success) {
          failure ??= partRead;
          continue;
        }
        if (partRead.value === null) continue;
        acceptedPartJet = partRead.value;
      }
      if (acceptedHostJet === null) {
        const hostRead: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
          host,
          nextY,
          nextTheta,
        );
        if (!hostRead.success) {
          failure ??= hostRead;
          continue;
        }
        if (hostRead.value === null) continue;
        acceptedHostJet = hostRead.value;
      }
      x = next;
      p = acceptedPartJet;
      h = acceptedHostJet;
      f[0] = residual[0];
      f[1] = residual[1];
      f[2] = residual[2];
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
      return failure ?? { success: true, value: null };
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
  return { success: true, value: gap <= tolerance ? x : null };
}
