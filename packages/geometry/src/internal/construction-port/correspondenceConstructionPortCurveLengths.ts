import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionNative } from "../../geometry/loft/IAutoMovieLoftSectionNative";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { constructionPhase } from "../scalar-arithmetic/scalarArithmetic/constructionPhase";
import { locateSpan } from "../sorted-search/locateSpan";
import type { ICorrespondenceConstructionPortCurveLengthsLap } from "./ICorrespondenceConstructionPortCurveLengthsLap";
import type { ICorrespondenceConstructionPortCurveLengthsNewellResult } from "./ICorrespondenceConstructionPortCurveLengthsNewellResult";
import type { ICorrespondenceConstructionPortCurveLengthsRim } from "./ICorrespondenceConstructionPortCurveLengthsRim";

/**
 * Read the child's rail phase at each loop point by arclength share.
 *
 * Serves a split's child and a port alike. The ring is the child's rail at
 * its station (`railAt`). Each column takes the phase as far round the
 * ring, by share of length, as it stands round the loop: both run the same
 * way when their Newell normals agree, from the ring start where the
 * centred curves stand closest by least squares. Neither curve need be
 * star-shaped.
 */
export function correspondenceConstructionPortCurveLengths(
  at: IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>,
  loop: readonly AutoMovieVector3Tuple[],
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  const turn: number = 2 * Math.PI;
  const samples: number = 8 * loop.length;
  const ring: AutoMovieVector3Tuple[] = [];
  for (let j: number = 0; j <= samples; ++j) {
    const psi: number = (turn * j) / samples;
    const point: ReturnType<typeof at> = at(psi);
    if (!point.success) return point;
    ring.push([...point.value]);
  }
  function newell(
    points: readonly AutoMovieVector3Tuple[],
  ): ICorrespondenceConstructionPortCurveLengthsNewellResult {
    let centre: AutoMovieVector3Tuple = [0, 0, 0];
    for (const q of points)
      centre =
      AutoMovieGeometrySolidVector.add(centre, AutoMovieGeometrySolidVector.scale(q, 1 / points.length));
    let area: AutoMovieVector3Tuple = [0, 0, 0];
    points.forEach((q: AutoMovieVector3Tuple, j: number): void => {
      area = AutoMovieGeometrySolidVector.add(
        area,
        AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(q, centre), AutoMovieGeometrySolidVector.sub(points[(j + 1) % points.length]!, centre)),
      );
    });
    return { centre, normal: AutoMovieGeometrySolidVector.unit(area) };
  }
  const rim: ICorrespondenceConstructionPortCurveLengthsRim = newell(
    ring.slice(0, samples),
  );
  const lap: ICorrespondenceConstructionPortCurveLengthsLap = newell(loop);
  if (rim.normal === null)
    return refuseGeometry("construction", "the child's rail ring encloses no area");
  if (lap.normal === null)
    return refuseGeometry("construction", "the loop encloses no area");
  const sense: 1 | -1 = AutoMovieGeometrySolidVector.dot(rim.normal, lap.normal) > 0
    ? 1
    : -1;
  // Cumulative arclength round the ring at its samples, and round the loop at its columns.
  const along: number[] = [0];
  for (let j: number = 1; j <= samples; ++j)
    along.push(along[j - 1]! + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(ring[j]!, ring[j - 1]!)));
  const total: number = along[samples]!;
  const lapAlong: number[] = [0];
  for (let k: number = 1; k <= loop.length; ++k)
    lapAlong.push(
      lapAlong[k - 1]! + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(loop[k % loop.length]!, loop[k - 1]!)),
    );
  const lapTotal: number = lapAlong[loop.length]!;
  if (total <= 0 || lapTotal <= 0)
    return refuseGeometry("construction", "the child's rail ring or the loop has no length");
  // The phase and the point at an arclength round the ring, read linearly between its samples.
  function phaseAt(length: number): number {
    const x: number = constructionPhase(length, total);
    const j: number = locateSpan(along, x);
    const span: number = along[j + 1]! - along[j]!;
    return (turn * (j + (span > 0 ? (x - along[j]!) / span : 0))) / samples;
  }
  function pointAt(length: number): AutoMovieVector3Tuple {
    const x: number = constructionPhase(length, total);
    const j: number = locateSpan(along, x);
    const span: number = along[j + 1]! - along[j]!;
    const f: number = span > 0 ? (x - along[j]!) / span : 0;
    return AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.scale(ring[j]!, 1 - f),
      AutoMovieGeometrySolidVector.scale(ring[j + 1]!, f),
    );
  }
  // Where round the ring the loop's first column lands: of every sample, the one at which the loop's points and the ring's points taken
  // at the same shares of their lengths stand closest about their own centroids (the least sum of squared distances), the start a loft
  // between two closed curves takes so that the band does not twist. The angle of the loop's first point about the ring's centroid
  // would turn the whole band wherever that one point stands off the ring's shape.
  let anchor: number = 0;
  let least: number = Infinity;
  for (let j: number = 0; j < samples; ++j) {
    let cost: number = 0;
    for (let k: number = 0; k < loop.length && cost < least; ++k) {
      const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        AutoMovieGeometrySolidVector.sub(
          pointAt(along[j]! + sense * (lapAlong[k]! / lapTotal) * total),
          rim.centre,
        ),
        AutoMovieGeometrySolidVector.sub(loop[k]!, lap.centre),
      );
      cost += AutoMovieGeometrySolidVector.dot(d, d);
    }
    if (cost < least) [least, anchor] = [cost, j];
  }
  const start: number = along[anchor]!;
  const out: number[] = [];
  for (let k: number = 0; k < loop.length; ++k) {
    const psi: number = phaseAt(
      start + sense * (lapAlong[k]! / lapTotal) * total,
    );
    if (k === 0) {
      out.push(psi);
      continue;
    }
    const step: number =
      sense * constructionPhase(sense * (psi - out[k - 1]!), turn);
    if (!(step !== 0))
      return refuseGeometry("construction", `the child's rail phase does not advance at column ${k}`);
    out.push(out[k - 1]! + step);
  }
  return { success: true, value: out };
}
