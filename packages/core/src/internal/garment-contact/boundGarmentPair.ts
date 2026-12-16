import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";
import type { IndexedClothMoment } from "../soft-body-contact/IndexedClothMoment";
import { readIndexedClothPoint } from "../soft-body-contact/readIndexedClothPoint";
import { addScaled } from "../vectors/vector3/addScaled";
import { subtract } from "../vectors/vector3/subtract";
import type { IGarmentDistance } from "./IGarmentDistance";
import { garmentDistance } from "./garmentDistance";
import { separateGarmentPair } from "./separateGarmentPair";

/**
 * Interval inclusion as in Wang et al., A Large-scale Benchmark and an
 * Inclusion-based Algorithm for Continuous Collision Detection (2021).
 * Traverse left first. A sample can show contact, but only a separating
 * projection over the whole interval can discharge a candidate.
 */
export function boundGarmentPair(
  trial: Contact.ITrial,
  moment: IndexedClothMoment,
  a: readonly number[],
  b: readonly number[],
  clothFace: number,
  otherFace: number,
  self: boolean,
  guard: number,
  report: Contact.IReport,
): Contact.IReport {
  const ids: number[] = [...a, ...b];
  const p: Vector[] = ids.map((i: number): Vector => readIndexedClothPoint(moment.position, i));
  const v: Vector[] = ids.map((i: number, j: number): Vector =>
    subtract(readIndexedClothPoint(moment.predicted, i), p[j]!));
  const stationary: boolean = v.every((u: Vector): boolean =>
    u.x === v[0]!.x && u.y === v[0]!.y && u.z === v[0]!.z);
  const deviation: number = trial.cloth.deviation + (self ? trial.cloth : trial.wearer!).deviation;
  const clearance: number = self ? trial.selfClearance : trial.clearance;
  let intervals: number = 0;
  function sample(time: number): IGarmentDistance {
    const q: Vector[] = p.map((x: Vector, i: number): Vector => addScaled(x, v[i]!, time));
    return garmentDistance(q.slice(0, 3), q.slice(3));
  }
  function witness(
    from: number, to: number, time: number, hit: IGarmentDistance, overlap: boolean,
  ): Contact.IWitness {
    return {
      kind: overlap ? "overlap" : "unresolved", pair: self ? "self" : "wearer",
      clothFace, otherFace, from, to, time, gap: hit.distance - clearance,
      edgeOn: hit.edgeOn, edge: hit.edge,
    };
  }
  function visit(from: number, to: number, right: IGarmentDistance): Contact.IWitness | null {
    ++intervals;
    const mid: number = (from + to) / 2;
    const points: Vector[] = p.map((x: Vector, i: number): Vector => addScaled(x, v[i]!, mid));
    if (separateGarmentPair(points, v, (to - from) / 2, clearance + deviation + guard)) return null;
    const hit: IGarmentDistance = garmentDistance(points.slice(0, 3), points.slice(3));
    if (to - from <= trial.timeTolerance || intervals >= trial.budget ||
        !(mid > from && mid < to) || stationary) {
      if (hit.distance + deviation <= clearance) return witness(from, to, mid, hit, true);
      if (right.distance + (to === 1 ? 0 : deviation) <= clearance)
        return witness(from, to, to, right, true);
      return witness(from, to, mid, hit, false);
    }
    const left: Contact.IWitness | null = visit(from, mid, hit);
    if (left) return left;
    if (intervals >= trial.budget) return witness(mid, to, to, right, false);
    return visit(mid, to, right);
  }
  let finding: Contact.IWitness | null = null;
  if (stationary && separateGarmentPair(p, v, 0, clearance + deviation + guard)) ++intervals;
  else {
    const initial: IGarmentDistance = sample(0);
    if (initial.distance <= clearance) finding = witness(0, 0, 0, initial, true);
    else if (stationary) {
      ++intervals;
      finding = witness(0, 1, 0, initial, false);
    } else finding = visit(0, 1, sample(1));
  }
  const prior: Contact.IWitness | null = report.first;
  const first: Contact.IWitness | null = !prior || (finding && (finding.from < prior.from ||
    (finding.from === prior.from && finding.pair === prior.pair && finding.clothFace < prior.clothFace)))
    ? finding : prior;
  return {
    first, candidates: report.candidates + 1, intervals: report.intervals + intervals,
    unresolved: report.unresolved + (finding?.kind === "unresolved" ? 1 : 0),
  };
}
