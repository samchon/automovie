import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEngineSpectralField } from "../random/AutoMovieEngineSpectralField";

/**
 * Deep-water gravity waves. Use `ground(t)` to bind the surface for a hull
 * fit, or `particle` to follow a point from its rest coordinates.
 */
export namespace AutoMovieEngineWaterSurface {
  /** The surface at a plan point and second. */
  export interface ISample {
    /** World metres along +Y. */
    height: number;

    /** The unit normal, upward. */
    normal: IAutoMovieVector3;

    /** The water's velocity there, metres per second. */
    velocity: IAutoMovieVector3;
  }

  /** A surface prepared once. */
  export interface IPrepared {
    /**
     * Height, normal and particle velocity at world horizontal coordinates.
     *
     * @throws RangeError If the phase or upward normal is unrepresentable,
     *   or the inverse cannot meet its residual target.
     */
    at: (x: number, z: number, t: number) => ISample;

    /**
     * World position of the particle whose rest coordinates are `x`, `z`.
     *
     * @throws RangeError If the phase or horizontal position is unrepresentable.
     */
    particle: (x: number, z: number, t: number) => IAutoMovieVector3;

    /**
     * Bind one film second for repeated world horizontal surface queries.
     *
     * The resulting reads use the same residual target as `at`.
     *
     * @throws RangeError If the bound time gives an unrepresentable phase.
     *   Ground reads can likewise throw for an unrepresentable phase or
     *   normal, or an inverse that cannot meet its target.
     */
    ground: (t: number) => IAutoMovieMotionGround;

    /** Sum of the wave amplitudes, an upper bound in metres above rest. */
    crest: number;
  }

  /** Why a surface is refused. */
  export type RefusalKind = "waves" | "steepness" | "spectrum";

  /**
   * Prepare authored waves in the phase convention `k · x - ωt + phase`,
   * with phase zero at a crest. Positions use metres and reads use film seconds.
   *
   * Nonnegative steepnesses must sum to less than one. In exact arithmetic
   * this gives a globally invertible horizontal map with an upward normal.
   * Eulerian reads resolve the rest coordinates to film position resolution
   * and limit the phase error at the highest wavenumber to film angle
   * resolution. Zero-steepness waves leave those coordinates unchanged.
   *
   * Preparation bounds the whole field by summing the magnitudes of the
   * sinusoid coefficients for height, displacement, slope and velocity.
   * The bounds are conservative over all phases and rely on no cancellation.
   * Preparation and forward reads are linear in the wave count. An inverse
   * trial evaluates only waves with horizontal displacement.
   *
   * @see {@link https://jtessen.people.clemson.edu/reports/papers_files/coursenotes2004.pdf#page=7 | Tessendorf, Simulating Ocean Water (2004), §4.1}
   * @see {@link https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models | Finch, GPU Gems (2004), §1.2.3}
   * Wind seas use the Phillips long-wave cutoff, the fully developed sea
   * tail coefficient 0.0081, and forward cosine-squared directional energy.
   * The shortest wavelength truncates the band. Choppiness scales horizontal
   * displacement, limited to keep the horizontal map invertible.
   * @see {@link https://github.com/blender/blender/blob/2cf106e232cc15a1ce7848a16ec3a9c09bcc17ed/source/blender/blenkernel/intern/ocean.cc#L85 | Blender Phillips spectrum}
   */
  export function prepare(
    sea: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
    if (!Number.isFinite(sea.level))
      return refuse(
        sea.type === "sea" ? "spectrum" : "waves",
        "level",
        sea.level,
        "Give a finite water level in metres.",
      );
    if (sea.type === "sea") {
      const windSpeed: number = Math.hypot(sea.wind.x, sea.wind.z);
      const count: number = sea.count ?? 64;
      const choppiness: number = sea.choppiness ?? 0.5;
      if (!Number.isFinite(windSpeed) || windSpeed <= 0)
        return refuse(
          "spectrum",
          "wind",
          windSpeed,
          "Give a finite nonzero horizontal wind in metres per second.",
        );
      if (!Number.isFinite(sea.shortest) || sea.shortest <= 0)
        return refuse(
          "spectrum",
          "shortest",
          sea.shortest,
          "Give a finite positive wavelength in metres.",
        );
      if (!Number.isSafeInteger(count) || count < 1 || count > 0xffffffff)
        return refuse(
          "spectrum",
          "count",
          count,
          "Give a positive integer wave count.",
          {
            type: "range",
            minimum: 1,
            maximum: 0xffffffff,
            unit: "waves",
          },
        );
      if (!(0 <= choppiness && choppiness <= 1))
        return refuse(
          "steepness",
          "choppiness",
          choppiness,
          "Give a choppiness from zero to one.",
          { type: "range", minimum: 0, maximum: 1, unit: "ratio" },
        );
      const inverseScale = AutoMovieEngineGravity.STANDARD / windSpeed / windSpeed;
      const highest = (2 * Math.PI) / sea.shortest;
      // The Phillips exponential rounds to zero below this band.
      const lowest = inverseScale / Math.sqrt(746);
      if (!(lowest > 0 && highest > lowest && Number.isFinite(highest / lowest)))
        return refuse("spectrum", "shortest", sea.shortest,
          "Give a representable band containing wind-wave energy.");
      const dx = sea.wind.x / windSpeed;
      const dz = sea.wind.z / windSpeed;
      const waves: IAutoMovieWaterSurfaceGerstner.IWave[] = [];
      let totalSlope = 0;
      for (const mode of AutoMovieEngineSpectralField.draw({
        lowest, highest, count, seed: sea.seed, spread: 90,
        direction: { x: dx, y: 0, z: dz },
        // Convert the omega^-5 tail to k using omega^2 = g k.
        density: (k) => 0.00405 * Math.exp(-((inverseScale / k) ** 2)) / k / k / k,
        dispersion: (k) => SQRT_GRAVITY * Math.sqrt(k),
      })) {
        const k = Math.hypot(mode.vector.x, mode.vector.z);
        // Uniform bearings in the forward half-plane have mean cos^2 = 1/2.
        const alignment = Math.abs(
          dx * (mode.vector.x / k) + dz * (mode.vector.z / k),
        );
        const amplitude = mode.amplitude * Math.SQRT2 * alignment;
        if (amplitude === 0) continue;
        const slope = amplitude * k;
        totalSlope += slope;
        waves.push({
          direction: mode.vector,
          amplitude,
          steepness: slope,
          length: (2 * Math.PI) / k,
          phase: (mode.phase * 180) / Math.PI,
        });
      }
      if (!waves.length || !Number.isFinite(totalSlope))
        return refuse("spectrum", "wind", windSpeed, "Give a wind sea with representable energy and slopes.");
      const factor = choppiness / Math.max(1, 2 * totalSlope);
      for (const wave of waves) wave.steepness *= factor;
      return prepare({ type: "gerstner", level: sea.level, waves });
    }
    if (sea.waves.length === 0)
      return refuse("waves", "waves", 0, "Give at least one authored wave.");
    const waves: IWave[] = [];
    let crest: number = 0;
    let heightBound: number = Math.abs(sea.level);
    let steepness: number = 0;
    let maximumWavenumber: number = 0;
    let reachBound: number = 0;
    let slopeBound: number = 0;
    let riseRateBound: number = 0;
    let travelRateBound: number = 0;
    for (const [i, wave] of sea.waves.entries()) {
      const axis: string = `waves[${i}]`;
      if (!Number.isFinite(wave.amplitude) || wave.amplitude <= 0)
        return refuse(
          "waves",
          `${axis}.amplitude`,
          wave.amplitude,
          "Give a finite positive amplitude in metres.",
        );
      const k: number = (2 * Math.PI) / wave.length;
      if (!Number.isFinite(k) || !(k > 0))
        return refuse(
          "waves",
          `${axis}.length`,
          wave.length,
          "Give a positive wavelength with a finite positive wavenumber.",
        );
      const directionScale: number = Math.max(
        Math.abs(wave.direction.x),
        Math.abs(wave.direction.z),
      );
      if (!Number.isFinite(directionScale) || directionScale <= 0)
        return refuse(
          "waves",
          `${axis}.direction`,
          directionScale,
          "Give a finite nonzero horizontal direction.",
        );
      const phase: number = wave.phase ?? 0;
      if (!Number.isFinite(phase))
        return refuse(
          "waves",
          `${axis}.phase`,
          phase,
          "Give a finite phase in degrees.",
        );
      if (!(wave.steepness >= 0) || !(steepness + wave.steepness < 1))
        return refuse(
          "steepness",
          `${axis}.steepness`,
          wave.steepness,
          "Use nonnegative steepnesses whose sum is below one.",
        );
      const frequency: number = SQRT_GRAVITY * Math.sqrt(k);
      const reach: number = wave.steepness / k;
      const x: number = wave.direction.x / directionScale;
      const z: number = wave.direction.z / directionScale;
      const directionLength: number = Math.hypot(x, z);
      const dx: number = x / directionLength;
      const dz: number = z / directionLength;
      const slope: number = wave.amplitude * k;
      const riseRate: number = wave.amplitude * frequency;
      const travelRate: number = reach * frequency;
      crest += wave.amplitude;
      heightBound += wave.amplitude;
      steepness += wave.steepness;
      maximumWavenumber = Math.max(maximumWavenumber, k);
      // Differentiate the Gerstner sum in space and time, then use the triangle
      // inequality with |sin| and |cos| bounded by one (Tessendorf, eqs. 29–30).
      reachBound += reach;
      slopeBound += slope;
      riseRateBound += riseRate;
      travelRateBound += travelRate;
      if (
        ![
          heightBound,
          reachBound,
          slopeBound,
          riseRateBound,
          travelRateBound,
        ].every(Number.isFinite)
      )
        return refuse(
          "waves",
          axis,
          i,
          "Reduce the combined bound on height, displacement, slope or velocity.",
        );
      const shiftX: number = reach * dx;
      const shiftZ: number = reach * dz;
      if (wave.steepness > 0 && shiftX === 0 && shiftZ === 0)
        return refuse(
          "waves",
          axis,
          i,
          "Use zero steepness or give the wave a representable horizontal displacement.",
        );
      waves.push({
        amplitude: wave.amplitude,
        kx: k * dx,
        kz: k * dz,
        phase: ((phase % 360) * Math.PI) / 180,
        frequency,
        shiftX,
        shiftZ,
        slopeX: slope * dx,
        slopeZ: slope * dz,
        riseRate,
        travelX: travelRate * dx,
        travelZ: travelRate * dz,
        xx: wave.steepness * dx * dx,
        xz: wave.steepness * dx * dz,
        zz: wave.steepness * dz * dz,
      });
    }
    return {
      success: true,
      value: prepareWaves(sea.level, crest, steepness, maximumWavenumber, waves),
    };
  }

  interface IWave {
    amplitude: number;
    kx: number;
    kz: number;
    phase: number;
    frequency: number;
    shiftX: number;
    shiftZ: number;
    slopeX: number;
    slopeZ: number;
    riseRate: number;
    travelX: number;
    travelZ: number;
    xx: number;
    xz: number;
    zz: number;
  }

  interface IPlanPoint {
    x: number;
    z: number;
  }

  interface IHorizontal extends IPlanPoint {
    xx: number;
    xz: number;
    zz: number;
  }

  function prepareWaves(
    level: number,
    crest: number,
    steepness: number,
    maximumWavenumber: number,
    waves: readonly IWave[],
  ): IPrepared {
    const phaseTolerance: number =
      (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
    // Tessendorf, eqs. 29–30. A rest-position error d changes each phase
    // by at most |k| d, which can move the normal even for sub-millimetre d.
    const tolerance: number =
      (1 - steepness) *
      Math.min(
        AutoMovieEngineFilmTolerance.REFINEMENT,
        phaseTolerance / maximumWavenumber,
      );
    const displaced: readonly number[] = waves.flatMap((wave, i) =>
      wave.shiftX === 0 && wave.shiftZ === 0 ? [] : [i],
    );
    const phasesAt = (t: number): number[] =>
      waves.map(({ phase, frequency }) => checkedPhase(phase - frequency * t));
    const phasesOver = (
      x: number,
      z: number,
      phases: readonly number[],
    ): number[] =>
      waves.map(({ kx, kz }, i) => checkedPhase(kx * x + kz * z + phases[i]!));

    function horizontal(
      offset: IPlanPoint,
      phases: readonly number[],
    ): IHorizontal {
      let x: number = 0;
      let z: number = 0;
      let xx: number = 1;
      let xz: number = 0;
      let zz: number = 1;
      for (const i of displaced) {
        const wave: IWave = waves[i]!;
        const angle: number =
          phases[i]! + wave.kx * offset.x + wave.kz * offset.z;
        const sine: number = Math.sin(angle);
        const cosine: number = Math.cos(angle);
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
    function invert(phases: readonly number[]): IPlanPoint {
      let offset: IPlanPoint = { x: 0, z: 0 };
      if (displaced.length === 0) return offset;
      let state: IHorizontal = horizontal(offset, phases);
      let residual: number = Math.hypot(state.x, state.z);
      search: while (Number.isFinite(residual)) {
        if (residual <= tolerance) return offset;
        const determinant: number = state.xx * state.zz - state.xz * state.xz;
        if (!(determinant > 0)) break;
        const stepX: number =
          (state.zz * state.x - state.xz * state.z) / determinant;
        const stepZ: number =
          (state.xx * state.z - state.xz * state.x) / determinant;
        if (!Number.isFinite(stepX) || !Number.isFinite(stepZ)) break;
        for (let scale: number = 1; scale > 0; scale /= 2) {
          const next: IPlanPoint = {
            x: offset.x - scale * stepX,
            z: offset.z - scale * stepZ,
          };
          if (next.x === offset.x && next.z === offset.z) break;
          const candidate: IHorizontal = horizontal(next, phases);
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
    ): ISample {
      const phases: readonly number[] = phasesOver(x, z, timePhases);
      const offset: IPlanPoint = invert(phases);
      let height: number = level;
      let hx: number = 0;
      let hz: number = 0;
      let xx: number = 1;
      let xz: number = 0;
      let zz: number = 1;
      const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const [i, wave] of waves.entries()) {
        const angle: number = checkedPhase(
          phases[i]! + wave.kx * offset.x + wave.kz * offset.z,
        );
        const sine: number = Math.sin(angle);
        const cosine: number = Math.cos(angle);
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
      particle: (x, z, t) => {
        const phases: readonly number[] = phasesOver(x, z, phasesAt(t));
        const point: IAutoMovieVector3 = { x, y: level, z };
        for (const [i, wave] of waves.entries()) {
          const sine: number = Math.sin(phases[i]!);
          point.x -= wave.shiftX * sine;
          point.y += wave.amplitude * Math.cos(phases[i]!);
          point.z -= wave.shiftZ * sine;
        }
        if (!Number.isFinite(point.x) || !Number.isFinite(point.z))
          throw new RangeError("The water particle position is unrepresentable.");
        return point;
      },
      ground: (t) => {
        const phases: readonly number[] = phasesAt(t);
        return {
          height: (x, z) => {
            const angles: readonly number[] = phasesOver(x, z, phases);
            const offset: IPlanPoint = invert(angles);
            let height: number = level;
            for (const [i, wave] of waves.entries())
              height +=
                wave.amplitude *
                Math.cos(
                  checkedPhase(
                    angles[i]! + wave.kx * offset.x + wave.kz * offset.z,
                  ),
                );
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

  function checkedPhase(angle: number): number {
    if (!Number.isFinite(angle))
      throw new RangeError("The water wave phase is unrepresentable.");
    return angle;
  }

  function refuse(
    type: RefusalKind,
    axis: string,
    value: number,
    fix: string,
    feasible: IAutoMovieEngineRefusal["feasible"] = null,
  ): IAutoMovieEngineRefusal<RefusalKind> {
    return { success: false, type, axis, value, feasible, fix };
  }
}

const SQRT_GRAVITY: number = Math.sqrt(AutoMovieEngineGravity.STANDARD);
