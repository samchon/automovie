import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPatch,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySplineCurve } from "../../geometry/curve/AutoMovieGeometrySplineCurve";
import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSurfacePatch } from "../../geometry/surface/IAutoMovieSurfacePatch";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IPatchBoundaryCurve } from "./IPatchBoundaryCurve";

/**
 * Sample a patch's curve on its face until its chords stand within the
 * deviation, and read the face's tangent plane and curvature at the samples.
 *
 * With the unit normal `n` and the first and second forms `E F G` and
 * `L M N` the sum of the principal curvatures is
 * `(E N - 2 F M + G L) / (E G - F^2)` (do Carmo, Differential geometry of
 * curves and surfaces, section 3.3).
 *
 * @param scale Kernel units in one metre.
 */
export function readPatchBoundaryCurve(
  source: IAutoMovieConstructionPatch.IEnd | IAutoMovieConstructionPatch.ILoop,
  face: number,
  body: IAutoMovieSolidBody.IBody,
  deviation: number,
  scale: number,
): IAutoMovieResult<IPatchBoundaryCurve, IAutoMovieGeometryError, null> {
  const { surface, stations, inverted } = body.faces[face]!;
  const turn: number = 2 * Math.PI;
  const refuse = (reason: string, value: unknown) =>
    refuseGeometry("construction", `the curve on ${source.face} ${reason}`, {
      path: "boundaries",
      value,
    });
  const [first, last]: [number, number] = surface.domain ?? [
    stations[0]!,
    stations.at(-1)!,
  ];
  let at: (t: number) => [number, number];
  if (source.type === "end") {
    if (surface.period === undefined)
      return refuse("needs a face that closes round its phase", source.end);
    if (source.insets.length === 0 || source.insets.length === 2)
      return refuse("takes one inset, or three and more", source.insets);
    if (source.insets.some((inset) => inset < 0))
      return refuse("has a negative inset", source.insets);
    const into: number = source.end === "bottom" ? 1 : -1;
    const base: number = source.end === "bottom" ? first : last;
    const period: number = surface.period;
    const ring: [number, number][] = source.insets.map(
      (inset): [number, number] => [base + into * inset * scale, 0],
    );
    const controls: number[] =
      ring.length === 1 ? [] : AutoMovieGeometrySplineCurve.interpolate(ring);
    at = (t) => [
      ring.length === 1
        ? ring[0]![0]
        : AutoMovieGeometrySplineCurve.jet(controls, ring.length, t)[0],
      (t / turn) * period,
    ];
  } else {
    if (source.points.length < 3)
      return refuse("needs at least three points", source.points);
    // The author's phase is an angle; a chart may count its turn otherwise.
    const angle: number = (surface.period ?? turn) / turn;
    const controls: number[] = AutoMovieGeometrySplineCurve.interpolate(
      source.points.map(({ station, phase }) => [
        station * scale,
        phase * angle,
      ]),
    );
    at = (t) => {
      const jet = AutoMovieGeometrySplineCurve.jet(
        controls,
        source.points.length,
        t,
      );
      return [jet[0], jet[1]];
    };
  }
  const outward: number = surface.orientation * (inverted === true ? -1 : 1);
  const sample = (
    t: number,
  ): IAutoMovieResult<ISample, IAutoMovieGeometryError, null> => {
    const chart: [number, number] = at(t);
    if (chart[0] < first || chart[0] > last)
      return refuse("leaves its face", chart);
    const read = surface.jet(...chart);
    if (!read.success) return read;
    const { p, u, v, uu, uv, vv }: IAutoMovieSolidSurface.IJet = read.value;
    const normal: AutoMovieVector3Tuple | null = Vector.unit(
      Vector.scale(Vector.cross(u, v), outward),
    );
    if (normal === null)
      return refuse("passes a point without a tangent plane", chart);
    const [E, F, G]: number[] = [
      Vector.dot(u, u),
      Vector.dot(u, v),
      Vector.dot(v, v),
    ];
    const [L, M, N]: number[] = [uu, uv, vv].map((d) => Vector.dot(d, normal));
    return {
      success: true,
      value: {
        chart,
        point: [p[0], p[1], p[2]],
        normal,
        curvature: (E! * N! - 2 * F! * M! + G! * L!) / (E! * G! - F! * F!),
      },
    };
  };

  // Double the samples until each new one lies near its chord.
  let samples: ISample[] = [];
  for (let count: number = FEWEST;; count *= 2) {
    const next: ISample[] = [];
    let apart: number = samples.length === 0 ? Infinity : 0;
    for (let k: number = 0; k < count; ++k) {
      if (samples.length > 0 && k % 2 === 0) {
        next.push(samples[k / 2]!);
        continue;
      }
      const read = sample((turn * k) / count);
      if (!read.success) return read;
      next.push(read.value);
      if (samples.length === 0) continue;
      const a: ISample = samples[(k - 1) / 2]!;
      const b: ISample = samples[((k + 1) / 2) % samples.length]!;
      apart = Math.max(
        apart,
        Vector.distance(
          read.value.point,
          Vector.scale(Vector.add(a.point, b.point), 0.5),
        ),
      );
    }
    if (apart <= deviation && samples.length > 0) break;
    samples = next;
    if (count >= MOST)
      return refuse(
        `needs more than ${MOST} chords to stay within the deviation`,
        deviation,
      );
  }

  // The patch lies on the left of its boundary seen from outside: towards the
  // face's removed end, or inside the loop.
  const chart: [number, number][] = samples.map((s) => s.chart);
  let area: number = 0;
  chart.forEach(([u, v], k): void => {
    const [x, y]: [number, number] = chart[(k + 1) % chart.length]!;
    area += u * y - x * v;
  });
  // Seen from outside the chart's u, v axes turn left when the surface's normal
  // points out. Along growing phase the smaller stations then lie on the left.
  const left: boolean =
    source.type === "loop"
      ? area * outward > 0
      : (source.end === "bottom") === outward > 0;
  const count: number = samples.length;
  const keeps = (t: number): IAutoMovieConstructionPatch.Keep => {
    let keep: IAutoMovieConstructionPatch.Keep = source.keep;
    for (const stretch of source.stretches ?? [])
      if (positiveModulo(t - stretch.from, turn) < stretch.to - stretch.from)
        keep = stretch.keep;
    return keep;
  };
  const segments: IAutoMovieSurfacePatch.IBoundarySegment[] = samples.map(
    (_, i) => {
      const k: number = left ? i : (count - i) % count;
      const from: ISample = samples[k]!;
      const to: ISample = samples[(k + (left ? 1 : count - 1)) % count]!;
      const keep: IAutoMovieConstructionPatch.Keep = keeps(
        (turn * (k + (left ? 0.5 : -0.5))) / count,
      );
      return {
        start: from.point,
        ...(keep === "position"
          ? {}
          : {
              neighbour: {
                normals: [from.normal, to.normal] as const,
                ...(keep === "tangent"
                  ? {}
                  : { curvatures: [from.curvature, to.curvature] as const }),
              },
            }),
      };
    },
  );
  return {
    success: true,
    value: {
      face,
      kind:
        source.type === "loop"
          ? "hole"
          : source.end === "bottom"
            ? "start"
            : "end",
      chart,
      segments,
      reversed: !left,
      source,
    },
  };
}
/** Samples of a curve before it is divided, and the most it may take. */
const FEWEST: number = 16;

const MOST: number = 4096;

/** One sample: its chart point, place, outward normal and curvature sum. */
interface ISample {
  chart: [number, number];
  point: AutoMovieVector3Tuple;
  normal: AutoMovieVector3Tuple;
  curvature: number;
}
