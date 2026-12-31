import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshSweep,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieSweepSection,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { scaleByPowerOfTwo } from "../binary64/scaleByPowerOfTwo";
import { shewchukCrossProduct } from "../binary64/shewchuk/shewchukCrossProduct";
import { shewchukEstimate } from "../binary64/shewchuk/shewchukEstimate";
import { uniformPredicateShift } from "../binary64/uniformPredicateShift";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import * as vector3 from "../vectors/vector3";
import type { IPreparedSweep } from "./IPreparedSweep";
import type { ISweepPlace } from "./ISweepPlace";
import { attemptSweep } from "./attemptSweep";
import { compileSweepProfile } from "./compileSweepProfile";
import { mitreSlide } from "./mitreSlide";
import { orientSweep } from "./orientSweep";
import { prepareKnotValues } from "./prepareKnotValues";
import { prepareSweepLoop } from "./prepareSweepLoop";
import { prepareSweepSpine } from "./prepareSweepSpine";

/** Bind the sections of a sweep to its spine, or tell which statement gives no form. */
export function prepareSweep(
  { sweep, columns, joints, deviation = DRAWN_DEVIATION }: Pick<IAutoMovieMeshSweep.IProps, "sweep" | "columns" | "joints" | "deviation">,
): IAutoMovieResult<IPreparedSweep, IAutoMovieGeometryError, null> {
  const fixed: boolean = sweep.orientation === "fixed";
  const prepared = prepareSweepSpine(sweep.spine, fixed);
  if (!prepared.success) return prepared;
  const spine = prepared.value;
  const { stations } = sweep;
  if (stations.length === 0)
    return refuseGeometry("surface", "sweep needs at least one station", { path: "$input.sweep.stations", value: stations });
  if (columns !== undefined && (!Number.isSafeInteger(columns) || columns < 3))
    return refuseGeometry("mesh", "sweep mesh columns must be an integer of at least 3", { path: "$input.columns", value: columns });
  const holes: number = stations[0]!.holes?.length ?? 0;
  let axes: Map<number, IAutoMovieQuaternion> | undefined;
  let expansion: Float64Array | undefined;
  for (const [k, { at, holes: own = [], rotation }] of stations.entries()) {
    const path: string = `$input.sweep.stations[${k}]`;
    if (at < 0 || at > 1)
      return refuseGeometry("surface", `sweep station ${k} must lie on the spine, at from 0 to 1`, { path: `${path}.at`, value: at });
    if (k > 0 && at <= stations[k - 1]!.at)
      return refuseGeometry("surface", `sweep station ${k} does not follow station ${k - 1}`, { path: `${path}.at`, value: at });
    if (own.length !== holes)
      return refuseGeometry("surface", `sweep station ${k} must declare the same ${holes} holes as station 0`, { path: `${path}.holes`, value: own });
    if (!rotation) continue;
    if ("axes" in rotation) {
      const a = scaleAxis(rotation.axes[0]);
      const b = scaleAxis(rotation.axes[1]);
      const z = a && b && stationNormal(a, b, expansion ??= new Float64Array(4));
      if (!a || !z || (z.x === 0 && z.y === 0 && z.z === 0))
        return refuseGeometry("surface", "sweep station axes must span a representable plane", {
          path: `${path}.rotation.axes`, value: rotation.axes,
        });
      const x = vector3.normalize(a);
      (axes ??= new Map()).set(k, quaternionFromBasis(x, vector3.cross(z, x), z));
    } else if (hypotBinary64(rotation.x, rotation.y, rotation.z, rotation.w) === 0)
      return refuseGeometry("surface", "sweep station rotation must be a non-zero quaternion", { path: `${path}.rotation`, value: rotation });
  }
  const knots: number[] = stations.map(({ at }) => at);
  const smooth: boolean = sweep.walls === "smooth";
  const scaled = attemptSweep("$input.sweep.scale", sweep.scale, () => {
    if (!sweep.scale) return null;
    const curve = compileSweepProfile(sweep.scale, "sweep scale");
    return smooth
      ? curve
      : prepareKnotValues(
          sweep.scale.map(({ at }) => at),
          sweep.scale.map(({ value }) => value),
          false,
        );
  });
  if (!scaled.success) return scaled;
  const scale: (at: number) => number = scaled.value ?? (() => 1);
  // A section is drawn as finely as its largest size asks.
  const largest: number = sweep.scale
    ? Math.max(...sweep.scale.map(({ value }) => value))
    : 1;
  const loops: ((at: number) => IAutoMovieVector2[])[] = [];
  for (let l: number = 0; l <= holes; ++l) {
    const sections: IAutoMovieSweepSection[] = stations.map(
      ({ section, holes: own }) => l === 0 ? section : own![l - 1]!,
    );
    const loop = attemptSweep("$input.sweep.stations", sections, () =>
      prepareSweepLoop({
        sections,
        knots,
        smooth,
        columns,
        deviation: deviation / largest,
      }),
    );
    if (!loop.success) return loop;
    loops.push(loop.value);
  }
  const orientation = orientSweep({
    transport: spine,
    knots: Float64Array.from(knots),
    fixed,
  });
  for (const [k, { rotation: stated }] of stations.entries()) {
    if (!stated) continue;
    const rotation = "axes" in stated ? axes!.get(k)! : stated;
    orientation.given[k] = 1;
    const base: number = 4 * k;
    orientation.rotations[base] = rotation.x;
    orientation.rotations[base + 1] = rotation.y;
    orientation.rotations[base + 2] = rotation.z;
    orientation.rotations[base + 3] = rotation.w;
  }
  orientation.update();
  const extraMarks: number[] = [];
  for (const { at } of stations) if (at > 0 && at < 1) extraMarks.push(at);
  if (sweep.scale)
    for (const { at } of sweep.scale) if (at > 0 && at < 1) extraMarks.push(at);
  if (joints)
    for (const { at } of joints.stations) if (at > 0 && at < 1) extraMarks.push(at);
  const marks: number[] = mergeMarks(spine.points, extraMarks);
  const row: Float64Array = new Float64Array(12);
  const vector = (at: number): IAutoMovieVector3 => ({
    x: row[at]!,
    y: row[at + 1]!,
    z: row[at + 2]!,
  });
  // The direction in which the path arrives, whatever the turn of the section.
  const arrival = (at: number): IAutoMovieVector3 => {
    spine.frame(at, row, 0);
    return vector(9);
  };
  return {
    ...prepared,
    value: {
      length: spine.length,
      round: spine.round,
      marks,
      place: (at): ISweepPlace => {
        orientation.frame(at, row, 0);
        const frame = {
          origin: vector(0),
          x: vector(3),
          y: vector(6),
          normal: vector(9),
        };
        // Both lengths beside a corner run through a fixed section as it stands.
        const next: IAutoMovieVector3 | null = fixed ? null : spine.next(at);
        const way: IAutoMovieVector3 | null = next && arrival(at);
        const size: number = scale(at);
        return {
          frame,
          loops: loops.map((loop) => {
            const pts: IAutoMovieVector2[] = loop(at);
            if (size === 1) return pts;
            for (let j: number = 0; j < pts.length; ++j)
              pts[j] = { x: pts[j]!.x * size, y: pts[j]!.y * size };
            return pts;
          }),
          lift: ({ x, y }): IAutoMovieVector3 => {
            const flat: IAutoMovieVector3 = vector3.add(
              vector3.scale(frame.x, x),
              vector3.scale(frame.y, y),
            );
            return vector3.add(
              frame.origin,
              next === null || way === null
                ? flat
                : vector3.add(flat, vector3.scale(way, mitreSlide(flat, way, next))),
            );
          },
        };
      },
    },
  };
}

/** Scale both operands independently without rounding away their relative directions. */
function scaleAxis(axis: IAutoMovieVector3): IAutoMovieVector3 | null {
  const { x, y, z } = axis;
  const largest = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  const shift = uniformPredicateShift(largest, largest, 0);
  if (shift === null) return null;
  if (shift === 0) return axis;
  const scaled = {
    x: scaleByPowerOfTwo(x, shift),
    y: scaleByPowerOfTwo(y, shift),
    z: scaleByPowerOfTwo(z, shift),
  };
  if ((x && !scaled.x) || (y && !scaled.y) || (z && !scaled.z)) return null;
  return scaled;
}

/** Normalizing first can invent a turn for parallel axes or erase a small real one.
 * Sum both products with their roundoff before normalizing the cross product. */
function stationNormal(a: IAutoMovieVector3, b: IAutoMovieVector3, terms: Float64Array): IAutoMovieVector3 {
  const minor = (i: "x" | "y" | "z", j: "x" | "y" | "z"): number => {
    shewchukCrossProduct(a[i], a[j], b[i], b[j], terms);
    return shewchukEstimate(4, terms);
  };
  return vector3.normalize({ x: minor("y", "z"), y: minor("z", "x"), z: minor("x", "y") });
}

/** Merge extra interior marks into sorted spine marks, skipping any within 1e-12 of an earlier kept mark. */
function mergeMarks(
  spineMarks: readonly number[],
  extraMarks: number[],
): number[] {
  if (extraMarks.length === 0) return [...spineMarks];
  extraMarks.sort((a, b) => a - b);
  const merged: number[] = [];
  let si: number = 0;
  let ei: number = 0;
  const sLen: number = spineMarks.length;
  const eLen: number = extraMarks.length;
  while (si < sLen && ei < eLen) {
    const sv: number = spineMarks[si]!;
    const ev: number = extraMarks[ei]!;
    if (sv <= ev) {
      merged.push(sv);
      ++si;
    } else {
      // Shares of one place by two divisions differ in their last digits.
      const prev: number = merged.length > 0 ? merged[merged.length - 1]! : -Infinity;
      if (ev - prev > 1e-12 && sv - ev > 1e-12) merged.push(ev);
      ++ei;
    }
  }
  while (si < sLen) merged.push(spineMarks[si++]!);
  while (ei < eLen) {
    const ev: number = extraMarks[ei++]!;
    const prev: number = merged.length > 0 ? merged[merged.length - 1]! : -Infinity;
    if (ev - prev > 1e-12) merged.push(ev);
  }
  return merged;
}
