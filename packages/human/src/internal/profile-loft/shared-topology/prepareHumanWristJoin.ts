import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { fitHumanJoin } from "./fitHumanJoin";
import { mixPoint } from "./mixPoint";

/**
 * The oblique palm tape can meet the stylion plane twice. Order the
 * two courses on each generator, then split both at the same crossings.
 * Their material paths continue through a crossing in opposite orders.
 */
export function prepareHumanWristJoin(
  arm: IHumanSkinSketch, wrist: number, guard: number, columns: Float64Array,
  bearing: (column: number) => number, right: boolean, sections?: IHumanJoinSections,
) {
  const profile = arm.profile;
  const palmAt = profile?.palmAt;
  const hand = arm.palmStations;
  if (!hand || !profile?.frame || !palmAt) return undefined;
  const { origin, along } = profile.frame(wrist);
  const tolerance = sections?.accuracyMm ?? 1000 * HUMAN_SKIN_ACCURACY;
  const suffix = right ? ".right" : "";
  const count = arm.rows[0]!.length;
  const axial = (point: AutoMovieVector3Tuple) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, origin), along);
  const sample = (column: number) => {
    const palm = palmAt(hand.wrist, column);
    const radial = profile.at(wrist, bearing(column));
    return { palm, radial, column, height: axial(palm) };
  };
  const sites = Array.from(columns, sample);
  const crossed = sites.some(({ height }) => height >= 0);
  const release: Map<number, number> = new Map();
  // Only the free palm approach can move. Keep the base of the
  // thumb, the two wrist tapes and all distal hand stations intact.
  const after = (column: number, station: number): number => {
    if (station >= guard || station <= hand.wrist) return station;
    let start = release.get(column);
    if (start === undefined) {
      start = hand.wrist;
      let low = palmAt(start, column);
      if (axial(low) < 0) {
        let end = guard;
        let high = palmAt(end, column);
        if (axial(high) <= 0) {
          sections?.notes.push({
            node: "arm" + suffix, contract: "the palm clears the stylion before the thumb",
            detail: `Column ${column} reaches ${axial(high)} mm along the forearm at station ${guard}, expected above 0 mm.`,
          });
        } else {
          while (AutoMovieGeometrySolidVector.distance(low, high) > tolerance) {
            const mid: number = (start + end) / 2;
            if (mid === start || mid === end) break;
            const point = palmAt(mid, column);
            if (axial(point) < 0) {
              low = point;
              start = mid;
            } else {
              high = point;
              end = mid;
            }
          }
          start = end < guard ? end : start;
        }
      }
      release.set(column, start);
    }
    return start + (guard - start) * (station - hand.wrist) / (guard - hand.wrist);
  };
  const join = (builder: HumanQuadManifoldBuilder, owner: number, before: number[], beyond: number[]) => {
    const proximal: number[] = [];
    const distal: number[] = [];
    const armTape: number[] = [];
    const palmTape: number[] = [];
    const append = ({ palm, radial, column, height }: typeof sites[number], shared: boolean) => {
      const vertex = (p: AutoMovieVector3Tuple, place: number) =>
        builder.addVertexXYZ(right ? -p[0] : p[0], p[1], p[2], owner, place, column / count);
      const a = vertex(radial, wrist);
      const b = shared ? a : vertex(palm, hand.wrist);
      if (shared && AutoMovieGeometrySolidVector.distance(radial, palm) > tolerance) sections?.notes.push({
        node: "arm" + suffix, contract: "the two measured wrist paths meet",
        detail: `At column ${column} the two guides differ by ${AutoMovieGeometrySolidVector.distance(radial, palm)} mm, limit ${tolerance} mm. Retained the stylion.`,
      });
      armTape.push(a);
      palmTape.push(b);
      proximal.push(height < 0 ? b : a);
      distal.push(height < 0 ? a : b);
    };
    const approach = (loop: number[], k: number) => {
      const i = k * loop.length / sites.length;
      const left = Math.floor(i);
      const p = builder.getPosition(loop[left]!);
      return i === left ? p : mixPoint(p, builder.getPosition(loop[(left + 1) % loop.length]!), i - left);
    };
    for (let k = 0; k < sites.length; ++k) {
      const a = sites[k]!;
      const b = sites[(k + 1) % sites.length]!;
      append(a, a.height === 0);
      if (a.height !== 0) fitHumanJoin(builder, approach(before, k), proximal.at(-1)!, [],
        distal.at(-1)!, approach(beyond, k), "stylion" + suffix);
      if (a.height * b.height >= 0) continue;
      const delta = b.column - a.column;
      const turn = delta - count * Math.round(delta / count);
      let low = 0;
      let high = 1;
      let lowPoint = a.palm;
      let highPoint = b.palm;
      let best: typeof a | undefined;
      // Bisect in the wrapped source coordinate. The same root is
      // inserted once in each path, including across column zero.
      for (let step = 0; step < 53; ++step) {
        const t = (low + high) / 2;
        const column = a.column + turn * t;
        const mid = sample(column < 0 ? column + count : column >= count ? column - count : column);
        if (mid.column === a.column || mid.column === b.column) break;
        if (!best || Math.abs(mid.height) < Math.abs(best.height)) best = mid;
        if (mid.height === 0 || (AutoMovieGeometrySolidVector.distance(lowPoint, highPoint) <= tolerance
          && AutoMovieGeometrySolidVector.distance(mid.palm, mid.radial) <= tolerance)) break;
        if (mid.height * a.height > 0) {
          low = t;
          lowPoint = mid.palm;
        } else {
          high = t;
          highPoint = mid.palm;
        }
      }
      if (best) append(best, true);
    }
    builder.stitchLoops(proximal, before);
    for (let i = 0; i < proximal.length; ++i) {
      const j = (i + 1) % proximal.length;
      const a = proximal[i]!, b = distal[i]!, c = distal[j]!, d = proximal[j]!;
      if (a === b) {
        if (c !== d) builder.addTri(a, c, d);
      } else if (c === d) builder.addTri(a, b, c);
      else builder.addQuad(a, b, c, d);
    }
    builder.stitchLoops(beyond, distal);
    builder.recordBoundary("wrist" + suffix, armTape);
    builder.recordBoundary("palmWrist" + suffix, palmTape);
  };
  return { crossed, join, after };
}
