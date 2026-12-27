import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshSweep,
  IAutoMovieResult,
  IAutoMovieSweepSection,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { add, scale as scaleVector } from "../vectors/vector3";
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
  const prepared = prepareSweepSpine(sweep.spine);
  if (!prepared.success) return prepared;
  const spine = prepared.value;
  const { stations } = sweep;
  if (stations.length === 0)
    return refuseGeometry("surface", "sweep needs at least one station", { path: "$input.sweep.stations", value: stations });
  if (columns !== undefined && (!Number.isSafeInteger(columns) || columns < 3))
    return refuseGeometry("mesh", "sweep mesh columns must be an integer of at least 3", { path: "$input.columns", value: columns });
  const holes: number = stations[0]!.holes?.length ?? 0;
  for (const [k, { at, holes: own = [], rotation }] of stations.entries()) {
    const path: string = `$input.sweep.stations[${k}]`;
    if (at < 0 || at > 1)
      return refuseGeometry("surface", `sweep station ${k} must lie on the spine, at from 0 to 1`, { path: `${path}.at`, value: at });
    if (k > 0 && at <= stations[k - 1]!.at)
      return refuseGeometry("surface", `sweep station ${k} does not follow station ${k - 1}`, { path: `${path}.at`, value: at });
    if (own.length !== holes)
      return refuseGeometry("surface", `sweep station ${k} must declare the same ${holes} holes as station 0`, { path: `${path}.holes`, value: own });
    if (
      rotation &&
      hypotBinary64(rotation.x, rotation.y, rotation.z, rotation.w) === 0
    )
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
    fixed: sweep.orientation === "fixed",
  });
  for (const [k, { rotation }] of stations.entries()) {
    if (!rotation) continue;
    orientation.given[k] = 1;
    orientation.rotations.set(
      [rotation.x, rotation.y, rotation.z, rotation.w],
      4 * k,
    );
  }
  orientation.update();
  const marks: number[] = [...spine.points];
  for (
    const { at } of
    [...stations, ...sweep.scale ?? [], ...joints?.stations ?? []]
  )
    // Shares of one place by two divisions differ in their last digits.
    if (at > 0 && at < 1 && marks.every((mark) => Math.abs(mark - at) > 1e-12))
      marks.push(at);
  const row: Float64Array = new Float64Array(12);
  const vector = (at: number): IAutoMovieVector3 => ({
    x: row[at]!,
    y: row[at + 1]!,
    z: row[at + 2]!,
  });
  return {
    ...prepared,
    value: {
      length: spine.length,
      round: spine.round,
      marks: marks.sort((a, b) => a - b),
      place: (at): ISweepPlace => {
        orientation.frame(at, row, 0);
        const frame = {
          origin: vector(0),
          x: vector(3),
          y: vector(6),
          normal: vector(9),
        };
        const next: IAutoMovieVector3 | null = spine.next(at);
        const size: number = scale(at);
        return {
          frame,
          loops: loops.map((loop) =>
            loop(at).map(({ x, y }) => ({ x: x * size, y: y * size })),
          ),
          lift: ({ x, y }): IAutoMovieVector3 => {
            const flat: IAutoMovieVector3 = add(
              scaleVector(frame.x, x),
              scaleVector(frame.y, y),
            );
            return add(
              frame.origin,
              next === null
                ? flat
                : add(
                    flat,
                    scaleVector(
                      frame.normal,
                      mitreSlide(flat, frame.normal, next),
                    ),
                  ),
            );
          },
        };
      },
    },
  };
}
