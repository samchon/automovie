import { AutoMovieCoreGarmentSurface, AutoMovieCoreMotionSampling } from "@automovie/core";
import type { IAutoMovieRenderSoftPropFrame, IAutoMovieSoftBodySurface } from "@automovie/interface";

import type { ITake } from "../takes/structures/ITake";

/** Replay a single accepted support interval without fitting a cut or running contact tests. */
export namespace BakedGarment {
  /** Read only world particles for a poster. The panel split is a renderer concern. */
  export function positions(cut: ITake.IGarment): (seconds: number) => number[] {
    const at = bind(cut);
    return (seconds: number): number[] => {
      const sample = at(seconds);
      return typeof sample === "number" ? shift(cut.start, sample) : sample;
    };
  }

  function shift(xyz: readonly number[], height: number): number[] {
    return xyz.map((x: number, i: number): number => i % 3 === 1 ? x + height : x);
  }

  /** A support moves by a scalar displacement. Only a bend needs changing particles. */
  function bind(cut: ITake.IGarment): (seconds: number) => number | number[] {
    const { duration, start, motion, topology } = cut;
    const count: number = 3 * topology.masses.length;
    if (!(duration > 0 && Number.isFinite(duration)) || count < 9 ||
        start.length !== count || !start.every(Number.isFinite))
      throw new Error("Incomplete garment start for " + cut.subject);
    if (motion.type === "bend") return bend(start, motion, duration).at;
    if (!(motion.metres > 0 && Number.isFinite(motion.metres)))
      throw new Error("Invalid support motion for " + cut.subject);
    // Use the same stop law and parameter as the compiled position channel.
    const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
    return (seconds: number): number => seconds <= 0 ? 0
      : seconds >= duration ? motion.metres : motion.metres * share(seconds / duration);
  }

  /** Bind the knee miter and the rigid lower section to a single angle. */
  export function bend(start: number[], motion: ITake.IBend, duration: number) {
    const { knee, radians, ring, shin } = motion;
    if (!(radians > 0 && radians < Math.PI && Number.isFinite(knee)) ||
        !ring.length || !shin.length ||
        [...ring, ...shin].some((i) => !Number.isInteger(i) || i < 0 || 3 * i + 2 >= start.length))
      throw new Error("Incomplete knee support");
    const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
    let radii: number[] | undefined;
    function turn(angle: number): number[] {
      const xyz = start.slice();
      if (angle === 0) return xyz;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const slope = Math.tan(angle / 2);
      for (const id of ring) xyz[3 * id + 1] = knee - start[3 * id + 2]! * slope;
      for (const id of shin) {
        const i = 3 * id;
        const y = start[i + 1]! - knee;
        const z = start[i + 2]!;
        xyz[i + 1] = knee + y * c - z * s;
        xyz[i + 2] = y * s + z * c;
      }
      return xyz;
    }
    return {
      turn,
      at(seconds: number): number[] {
        return turn(seconds <= 0 ? 0 : seconds >= duration ? radians : radians * share(seconds / duration));
      },
      // In angle space the circular path has second derivative of norm r.
      // The miter has |y''| = |z| tan(a/2) sec²(a/2) / 2, increasing on [0, pi).
      // Linear interpolation error is bounded by max |p''| times span² / 8.
      envelope(from: number, to: number) {
        radii ??= shin.map((i) => Math.hypot(start[3 * i + 1]! - knee, start[3 * i + 2]!));
        const scale = (to - from) ** 2 / 8;
        const t = Math.tan(to / 2);
        const miter = scale * t * (1 + t * t) / 2;
        const vertexDeviations = new Float64Array(start.length / 3);
        let deviation = 0;
        for (const i of ring) {
          vertexDeviations[i] = Math.abs(start[3 * i + 2]!) * miter;
          deviation = Math.max(deviation, vertexDeviations[i]!);
        }
        for (const [j, i] of shin.entries()) {
          vertexDeviations[i] = radii[j]! * scale;
          deviation = Math.max(deviation, vertexDeviations[i]!);
        }
        return { vertexDeviations, deviation };
      },
    };
  }

  /** Build the indexed material charts once and expand the requested pose. */
  export function prepare(cut: ITake.IGarment): (seconds: number) => IAutoMovieRenderSoftPropFrame {
    const read = bind(cut);
    const project = AutoMovieCoreGarmentSurface.prepare(cut.subject, cut.topology);
    if (!project.success) throw new Error("Invalid garment topology for " + cut.subject);
    const base = cut.motion.type === "lift" ? project.value(cut.start, 0) : undefined;
    return (seconds: number): IAutoMovieRenderSoftPropFrame => {
      const sample = read(seconds);
      const step = seconds >= cut.duration ? 1 : 0;
      const surface = typeof sample === "number"
        ? translate(base!, sample, step)
        : project.value(sample, step);
      return { subject: cut.subject, status: "derived", finish: cut.finish, surface };
    };
  }

  /** The bound renderer borrows immutable charts and normals throughout the lift. */
  function translate(base: IAutoMovieSoftBodySurface, height: number, step: number): IAutoMovieSoftBodySurface {
    const { domain, mesh, bounds } = base;
    return {
      domain, step,
      mesh: { ...mesh, positions: shift(mesh.positions, height) },
      bounds: bounds && {
        min: { ...bounds.min, y: bounds.min.y + height },
        max: { ...bounds.max, y: bounds.max.y + height },
      },
    };
  }
}
