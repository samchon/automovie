import { AutoMovieCoreGarmentBudget, AutoMovieCoreGarmentSurface, AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type {
  IAutoMovieError, IAutoMovieGarmentHistory, IAutoMovieMeshPhysicalSource,
  IAutoMovieMotionCurve, IAutoMovieMotionPositionTrack, IAutoMovieMotionSecondsInput,
  IAutoMovieResult, IAutoMovieSoftBodySurface, IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentDressing as Dressing } from "../../garment/AutoMovieMotionGarmentDressing";
import type { AutoMovieMotionGarmentPose as Pose } from "../../garment/AutoMovieMotionGarmentPose";
import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";

type Result = IAutoMovieResult<Pose.ICarried, IAutoMovieError, null>;

function translate(values: ArrayLike<number>, delta: Vector): number[] {
  const out: number[] = new Array<number>(values.length);
  for (let i: number = 0; i < values.length; i += 3) {
    out[i] = values[i]! + delta.x;
    out[i + 1] = values[i + 1]! + delta.y;
    out[i + 2] = values[i + 2]! + delta.z;
  }
  return out;
}

function shift(point: Vector, delta: Vector): Vector {
  return { x: point.x + delta.x, y: point.y + delta.y, z: point.z + delta.z };
}

/** Translation preserves the complete normal field and material parametrization. */
function project(surface: IAutoMovieSoftBodySurface, delta: Vector, step: number): IAutoMovieSoftBodySurface {
  const { mesh, bounds, domain } = surface;
  const physical = mesh.physicalVertices!;
  return {
    domain, step,
    mesh: {
      positions: translate(mesh.positions, delta),
      normals: mesh.normals!.slice(), indices: mesh.indices!.slice(), uvs: mesh.uvs!.slice(), skin: null,
      physicalVertices: {
        vertices: physical.vertices.slice(),
        sources: physical.sources.map((p: IAutoMovieMeshPhysicalSource): IAutoMovieMeshPhysicalSource => ({ ...p })),
      },
    },
    bounds: bounds && { min: shift(bounds.min, delta), max: shift(bounds.max, delta) },
  };
}

export function prepareGarmentCarry(track: Pose.ICarry): Result {
  const { subject, item, material, cut, topology, limit, shape } = track;
  const keys = track.boundaries.map(({ time, support, offset }) => ({ time, support, offset: { ...offset } }));
  function refuse(path: string, value: unknown, expected: string): Result {
    return { success: false, value: null, errors: [{
      domain: "geometry", kind: "surface", severity: "error", path, value, expected,
      reason: "Invalid fixed-shape support motion for " + subject,
      fix: "Correct the support keys or use a deforming garment history.",
    }] };
  }
  if (keys.length < 2 || ![subject, item, material, cut].every((s: string): boolean => !!s.trim()))
    return refuse("track", subject, "Named generations and at least two support keys.");
  const budget = AutoMovieCoreGarmentBudget.check([
    { particles: topology.masses.length, samples: 1, copies: 1 },
  ], limit);
  if (!budget.success) return budget;
  const commands: IAutoMovieMotionCurve[] = [];
  const inputs: IAutoMovieMotionSecondsInput[] = [];
  const rates: Vector[] = [];
  for (const [i, key] of keys.entries()) {
    const { time, support, offset } = key;
    if (!support.trim() || !Number.isFinite(time) ||
        ![offset.x, offset.y, offset.z].every((n: number): boolean => Number.isFinite(n) && (i > 0 || n === 0)))
      return refuse("boundaries[" + i + "]", key, "Finite support keys starting at zero displacement.");
    inputs.push({ type: "seconds", name: "t" + i, value: time });
    if (!i) continue;
    const prior = keys[i - 1]!;
    const duration: number = time - prior.time;
    if (!(duration > 0 && Number.isFinite(duration)))
      return refuse("boundaries[" + i + "].time", time, "Finite duration after " + prior.time);
    const rate: Vector = { x: 0, y: 0, z: 0 };
    for (const axis of ["x", "y", "z"] as const) {
      const v: number = (offset[axis] - prior.offset[axis]) / duration;
      const previous: number = rates[i - 2]?.[axis] ?? v;
      if (!Number.isFinite(v * (shape === "linear" ? 1 : 1.875)) ||
          (shape === "linear" && Math.abs(v - previous) > Number.EPSILON * Math.max(1, Math.abs(previous))))
        return refuse("boundaries[" + i + "].offset." + axis, v, "Finite continuous velocity, previous rate " + previous);
      rate[axis] = v;
    }
    rates.push(rate);
    commands.push({
      type: "curve", source: subject + "[" + i + "]", start: "t" + (i - 1), end: "t" + i, shape,
      keys: { type: "position", channel: { type: "position", entity: subject, name: "offset", frame: "world" },
        from: prior.offset, to: offset },
    });
  }
  const compiled = AutoMovieMotionCompiler.compile({ roots: [{
    name: subject, parameters: inputs.map(({ name }) => ({ name, type: "seconds" as const })),
    commands, outputs: commands.map((_: IAutoMovieMotionCurve, i: number): number => i),
  }] });
  if (!compiled.success) return compiled;
  const bound = compiled.value.bind(inputs);
  if (!bound.success) return { success: false, value: null, errors: bound.errors };
  const tracks: IAutoMovieMotionPositionTrack[] = [];
  for (const output of bound.value) {
    if (output.type !== "track" || output.value.type !== "position")
      return refuse("outputs", output.type, "A support displacement track.");
    tracks.push(output.value);
  }
  const surface = AutoMovieCoreGarmentSurface.prepare(subject, topology);
  if (!surface.success) return surface;
  const fitted = track.fit(keys[0]!);
  if (!fitted.success) return fitted;
  const { positions, topology: binding } = fitted.value;
  if ((binding && binding !== topology) || positions.length !== 3 * topology.masses.length)
    return refuse("fit", binding, "The declared sewn particle layout.");
  const entry: number[] = Array.from(positions);
  let prior: number[] = entry;
  for (const [i, key] of keys.entries()) {
    const next: number[] = i ? translate(entry, key.offset) : entry;
    if (!next.every((x: number): boolean => Number.isFinite(Math.fround(x))))
      return refuse("boundaries[" + i + "]", key, "Finite drawable particle coordinates.");
    if (i) {
      const check = track.check(keys[i - 1]!, key, prior, next);
      if (!check.success) return { success: false, value: null, errors: check.errors };
    }
    prior = next;
  }
  const base: IAutoMovieSoftBodySurface = surface.value(entry, 0);
  const after = AutoMovieCoreKeyframeSearch.prepareFirstAfter(keys.length, (i: number): number => keys[i]!.time);
  const start: number = keys[0]!.time;
  const end: number = keys.at(-1)!.time;
  return { success: true, value: {
    subject, item, material, cut, start, end,
    sample(t: number): IAutoMovieGarmentHistory.IFrame | null {
      if (!(t >= start && t <= end)) return null;
      const i: number = after(t) - 1;
      const offset: Vector = i === tracks.length ? keys[i]!.offset : tracks[i]!.at(t);
      return { time: t, support: keys[i]!.support, surface: project(base, offset, i) };
    },
    read(t: number): Dressing.IMaterial | undefined {
      if (!(t >= start && t <= end)) return undefined;
      const i: number = Math.min(after(t) - 1, tracks.length - 1);
      const path: IAutoMovieMotionPositionTrack = tracks[i]!;
      const u: number = (t - path.start) / (path.end - path.start);
      const speed: number = shape === "linear" ? 1 : 30 * u * u * (1 - u) * (1 - u);
      const rate: Vector = rates[i]!;
      const velocities: Float64Array = new Float64Array(entry.length);
      for (let j: number = 0; j < entry.length; j += 3) {
        velocities[j] = rate.x * speed;
        velocities[j + 1] = rate.y * speed;
        velocities[j + 2] = rate.z * speed;
      }
      return { item, material, velocities, positions: translate(entry, path.at(t)) };
    },
  } };
}
