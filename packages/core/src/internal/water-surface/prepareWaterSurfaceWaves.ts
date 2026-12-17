import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreWaterSurface } from "../../fluid/AutoMovieCoreWaterSurface";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import { FILM_REFINEMENT_ANGLE } from "../film-tolerance/FILM_REFINEMENT_ANGLE";
import type { IWaterSurfaceHorizontal } from "./IWaterSurfaceHorizontal";
import type { IWaterSurfacePlanPoint } from "./IWaterSurfacePlanPoint";
import type { IWaterSurfaceWave } from "./IWaterSurfaceWave";
import { checkedWaterPhase } from "./checkedWaterPhase";

/**
 * Bind admitted waves into the Eulerian, Lagrangian and ground readers.
 *
 * The inverse resolves rest coordinates to film position resolution and the
 * phase at the highest wavenumber to film angle resolution, scaled by the
 * Jacobian's lower eigenvalue bound `1 - steepness`.
 */
export function prepareWaterSurfaceWaves(
  level: number,
  crest: number,
  steepness: number,
  maximumWavenumber: number,
  waves: readonly IWaterSurfaceWave[],
): AutoMovieCoreWaterSurface.IPrepared {
  const phaseTolerance: number = (FILM_REFINEMENT_ANGLE * Math.PI) / 180;
  // Tessendorf, eqs. 29–30. A rest-position error d changes each phase
  // by at most |k| d, which can move the normal even for sub-millimetre d.
  const tolerance: number =
    (1 - steepness) *
    Math.min(FILM_REFINEMENT, phaseTolerance / maximumWavenumber);
  const displaced: readonly number[] = waves.flatMap((wave, i) =>
    wave.shiftX === 0 && wave.shiftZ === 0 ? [] : [i],
  );
  // Each synchronous inversion ends at its last horizontal evaluation,
  // including when the initial residual already passes. Only displaced
  // waves write these slots. No result retains the scratch arrays.
  const sineAt = new Float64Array(displaced.length === 0 ? 0 : waves.length);
  const cosineAt = new Float64Array(sineAt.length);
  const phasesAt = (t: number): number[] =>
    waves.map(({ phase, frequency }) =>
      checkedWaterPhase(phase - frequency * t),
    );
  const phasesOver = (
    x: number,
    z: number,
    phases: readonly number[],
  ): number[] =>
    waves.map(({ kx, kz }, i) =>
      checkedWaterPhase(kx * x + kz * z + phases[i]!),
    );

  function horizontal(
    offset: IWaterSurfacePlanPoint,
    phases: readonly number[],
  ): IWaterSurfaceHorizontal {
    let x: number = 0;
    let z: number = 0;
    let xx: number = 1;
    let xz: number = 0;
    let zz: number = 1;
    for (const i of displaced) {
      const wave: IWaterSurfaceWave = waves[i]!;
      const angle: number =
        phases[i]! + wave.kx * offset.x + wave.kz * offset.z;
      const sine: number = Math.sin(angle);
      const cosine: number = Math.cos(angle);
      sineAt[i] = sine;
      cosineAt[i] = cosine;
      x += wave.shiftX * sine;
      z += wave.shiftZ * sine;
      xx -= wave.xx * cosine;
      xz -= wave.xz * cosine;
      zz -= wave.zz * cosine;
    }
    return { x: offset.x - x, z: offset.z - z, xx, xz, zz };
  }

  // Boyd and Vandenberghe, Convex Optimization (2004), §10.3. The
  // horizontal Jacobian is symmetric with eigenvalues >= 1 - steepness.
  // Return only when the computed residual meets that inverse bound.
  function invert(phases: readonly number[]): IWaterSurfacePlanPoint {
    let offset: IWaterSurfacePlanPoint = { x: 0, z: 0 };
    if (displaced.length === 0) return offset;
    let state: IWaterSurfaceHorizontal = horizontal(offset, phases);
    let residual: number = Math.hypot(state.x, state.z);
    search: while (Number.isFinite(residual)) {
      if (residual <= tolerance) return offset;
      const determinant: number = state.xx * state.zz - state.xz * state.xz;
      if (!(determinant > 0)) break;
      const stepX: number =
        (state.zz * state.x - state.xz * state.z) / determinant;
      const stepZ: number =
        (state.xx * state.z - state.xz * state.x) / determinant;
      // A near-singular Jacobian overflows the Newton step.
      if (!Number.isFinite(stepX) || !Number.isFinite(stepZ)) break;
      for (let scale: number = 1; scale > 0; scale /= 2) {
        const next: IWaterSurfacePlanPoint = {
          x: offset.x - scale * stepX,
          z: offset.z - scale * stepZ,
        };
        if (next.x === offset.x && next.z === offset.z) break;
        const candidate: IWaterSurfaceHorizontal = horizontal(next, phases);
        const error: number = Math.hypot(candidate.x, candidate.z);
        if (error <= tolerance || error < (1 - scale / 4) * residual) {
          offset = next;
          state = candidate;
          residual = error;
          continue search;
        }
      }
      break;
    }
    throw new RangeError(
      "The water surface inverse could not resolve the rest coordinates and wave phase to film resolution.",
    );
  }

  function sample(
    x: number,
    z: number,
    timePhases: readonly number[],
  ): AutoMovieCoreWaterSurface.ISample {
    const phases: readonly number[] = phasesOver(x, z, timePhases);
    const offset: IWaterSurfacePlanPoint = invert(phases);
    let height: number = level;
    let hx: number = 0;
    let hz: number = 0;
    let xx: number = 1;
    let xz: number = 0;
    let zz: number = 1;
    const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [i, wave] of waves.entries()) {
      let sine: number;
      let cosine: number;
      if (wave.shiftX === 0 && wave.shiftZ === 0) {
        const angle: number = checkedWaterPhase(
          phases[i]! + wave.kx * offset.x + wave.kz * offset.z,
        );
        sine = Math.sin(angle);
        cosine = Math.cos(angle);
      } else {
        sine = sineAt[i]!;
        cosine = cosineAt[i]!;
      }
      height += wave.amplitude * cosine;
      hx -= wave.slopeX * sine;
      hz -= wave.slopeZ * sine;
      xx -= wave.xx * cosine;
      xz -= wave.xz * cosine;
      zz -= wave.zz * cosine;
      velocity.x += wave.travelX * cosine;
      velocity.y += wave.riseRate * sine;
      velocity.z += wave.travelZ * cosine;
    }
    // Scale the cross product before multiplying by the horizontal
    // Jacobian. Finite slopes can otherwise overflow the unnormalized normal.
    const scale: number = Math.max(1, Math.abs(hx), Math.abs(hz));
    const scaledHx: number = hx / scale;
    const scaledHz: number = hz / scale;
    const nx: number = xz * scaledHz - zz * scaledHx;
    const ny: number = (xx * zz - xz * xz) / scale;
    const nz: number = xz * scaledHx - xx * scaledHz;
    const norm: number = Math.hypot(nx, ny, nz);
    const up: number = ny / norm;
    if (!(up > 0))
      throw new RangeError(
        "The upward water surface normal is unrepresentable.",
      );
    return {
      height,
      normal: { x: nx / norm, y: up, z: nz / norm },
      velocity,
    };
  }

  return {
    crest,
    at: (x, z, t) => sample(x, z, phasesAt(t)),
    frame: (t) => {
      const phases = phasesAt(t);
      return (x, z) => sample(x, z, phases);
    },
    particle: (x, z, t) => {
      const phases: readonly number[] = phasesOver(x, z, phasesAt(t));
      const point: IAutoMovieVector3 = { x, y: level, z };
      for (const [i, wave] of waves.entries()) {
        const sine: number = Math.sin(phases[i]!);
        point.x -= wave.shiftX * sine;
        point.y += wave.amplitude * Math.cos(phases[i]!);
        point.z -= wave.shiftZ * sine;
      }
      // Summed horizontal shifts can overflow far from the origin.
      if (!Number.isFinite(point.x) || !Number.isFinite(point.z))
        throw new RangeError("The water particle position is unrepresentable.");
      return point;
    },
    ground: (t) => {
      const phases: readonly number[] = phasesAt(t);
      return {
        height: (x, z) => {
          const angles: readonly number[] = phasesOver(x, z, phases);
          const offset: IWaterSurfacePlanPoint = invert(angles);
          let height: number = level;
          for (const [i, wave] of waves.entries()) {
            const cosine = wave.shiftX === 0 && wave.shiftZ === 0
              ? Math.cos(checkedWaterPhase(angles[i]! + wave.kx * offset.x + wave.kz * offset.z))
              : cosineAt[i]!;
            height += wave.amplitude * cosine;
          }
          return height;
        },
        normal: (x, z) => sample(x, z, phases).normal,
        sample: (x, z) => {
          const { height, normal } = sample(x, z, phases);
          return { height, normal };
        },
      };
    },
  };
}
