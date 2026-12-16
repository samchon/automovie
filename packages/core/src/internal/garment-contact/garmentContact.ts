import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";
import { powBinary64 } from "../binary64/binary64Operations";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IndexedClothMoment } from "../soft-body-contact/IndexedClothMoment";
import type { IndexedClothSweptQuery } from "../soft-body-contact/IndexedClothSweptQuery";
import { prepareIndexedClothSweptTree } from "../soft-body-contact/prepareIndexedClothSweptTree";
import { boundGarmentPair } from "./boundGarmentPair";
import { collectGarmentSupport } from "./collectGarmentSupport";
import { prepareGarmentFaceSpan } from "./prepareGarmentFaceSpan";

/** Refit one swept tree for each bank using trial snapshots, never the accepted buffers. */
export function garmentContact(trial: Contact.ITrial): Contact.Result {
  const { cloth, wearer, activation, clearance, selfClearance, budget, timeTolerance } = trial;
  const errors: IAutoMovieGeometryError[] = [];
  function reject(path: string, reason: string): void {
    errors.push(...refuseGeometry("mesh", reason, { path }).errors);
  }
  for (const field of ["clearance", "selfClearance", "activation"] as const)
    if (!(trial[field] >= 0 && Number.isFinite(trial[field])))
      reject(field, "Expected a finite nonnegative distance.");
  if (!(timeTolerance > 0 && timeTolerance <= 1)) reject("timeTolerance", "Invalid time fraction.");
  if (!(Number.isSafeInteger(budget) && budget > 0)) reject("budget", "Expected a positive interval count.");
  const count: number = cloth.start.length / 3;
  const maximum: number = powBinary64(Number.MAX_VALUE, 1 / 8) / 16;
  let scale: number = 1;
  const stream: boolean = !!wearer && wearer.indices.length > cloth.indices.length;
  function faces(motion: Contact.IMotion, path: string, offset: number): number[][] {
    const { start, end, indices, deviation } = motion;
    if (!(deviation >= 0 && Number.isFinite(deviation))) reject(path + ".deviation", "Invalid chord error.");
    const local = motion.vertexDeviations;
    if (local !== undefined) {
      if (local.length !== start.length / 3)
        reject(path + ".vertexDeviations", "Expected one bound per physical point.");
      else for (let i = 0; i < local.length; ++i)
        if (!(local[i]! >= 0 && local[i]! <= deviation)) {
          reject(path + ".vertexDeviations[" + i + "]", "Bound outside the broad-phase envelope.");
          break;
        }
    }
    if (start.length !== end.length || !start.length || start.length % 3)
      reject(path, "Expected matching nonempty XYZ buffers.");
    for (const key of ["start", "end"] as const)
      for (let i: number = 0; i < motion[key].length; ++i) {
        const value: number = Math.abs(motion[key][i]!);
        // Keep cross products, squared normals and plane tests representable.
        if (!(value <= maximum)) {
          reject(path + "." + key + "[" + i + "]", "Unrepresentable coordinate.");
          break;
        }
        scale = Math.max(scale, value);
      }
    const result: number[][] = [];
    if (!indices.length || indices.length % 3) reject(path + ".indices", "Expected triangle triples.");
    for (let i: number = 0; i + 2 < indices.length; i += 3) {
      const a: number = indices[i]!;
      const b: number = indices[i + 1]!;
      const c: number = indices[i + 2]!;
      if (a === b || b === c || c === a || ![a, b, c].every((j: number): boolean =>
        Number.isInteger(j) && j >= 0 && j < start.length / 3))
        reject(path + ".indices[" + i + "]", "Invalid physical triangle.");
      else if (!stream || path === "cloth") result.push([a + offset, b + offset, c + offset]);
    }
    return result;
  }
  const clothFaces: number[][] = faces(cloth, "cloth", 0);
  const bodyFaces: number[][] = wearer ? faces(wearer, "wearer", count) : [];
  if (errors.length) return { success: false, value: null, errors };
  function pack(key: "start" | "end"): Float64Array {
    const out: Float64Array = new Float64Array(cloth.start.length + (wearer?.start.length ?? 0));
    out.set(cloth[key]);
    if (wearer) out.set(wearer[key], cloth.start.length);
    return out;
  }
  const position: Float64Array = pack("start");
  const stationary: boolean = cloth.start === cloth.end && wearer?.start === wearer?.end;
  const moment: IndexedClothMoment = {
    position, predicted: stationary ? position : pack("end"), inverseMass: new Float64Array(0),
  };
  // Outward padding for binary64 subtraction, interpolation and distance tests.
  const guard: number = 128 * Number.EPSILON * scale;
  let report: Contact.IReport = { first: null, candidates: 0, intervals: 0, unresolved: 0 };
  const support: Contact.ISupport[] | undefined = trial.collectSupport ? [] : undefined;
  function skinPair(a: number[], b: number[], i: number, j: number): void {
    report = boundGarmentPair(trial, moment, a, b, i, j, false, guard, report);
    if (support && !report.first)
      collectGarmentSupport(moment.predicted, a, b, i, j, clearance, activation, guard, support);
  }
  function inspect(bank: number[][], self: boolean): void {
    const margin: number = (self ? selfClearance : clearance) + activation + guard +
      cloth.deviation + (self ? cloth : wearer!).deviation;
    const query: IndexedClothSweptQuery = prepareIndexedClothSweptTree(bank, margin)()(moment);
    for (const [i, a] of clothFaces.entries()) {
      if (self && i + 1 === bank.length) break;
      query(a, self ? i + 1 : 0, (j: number): void => {
        const b: number[] = bank[j]!;
        if (!self) return skinPair(a, b, i, j);
        if (a.some((v: number): boolean => b.includes(v))) {
          // Exempt the shared feature only. An opposite corner can still
          // hit the neighboring face when a hinge folds back on itself.
          // Repeated indices let the same convex test handle a point or edge.
          const freeA: number[] = a.filter((v: number): boolean => !b.includes(v));
          const freeB: number[] = b.filter((v: number): boolean => !a.includes(v));
          if (freeA.length) {
            const first: number[] = a.map((v: number): number => b.includes(v) ? freeA[0]! : v);
            const second: number[] = b.map((v: number): number => a.includes(v) ? freeB[0]! : v);
            report = boundGarmentPair(trial, moment, first, b, i, j, true, guard, report);
            report = boundGarmentPair(trial, moment, a, second, i, j, true, guard, report);
            return;
          }
        }
        report = boundGarmentPair(trial, moment, a, b, i, j, self, guard, report);
      });
    }
  }
  if (wearer && stream) {
    // A detailed body can have millions of triangles. Index the smaller
    // cloth bank and stream all skin triangles through that tree. Preserve
    // the cloth-first witness order independently of traversal direction.
    const margin: number = clearance + activation + guard + cloth.deviation + wearer.deviation;
    const query: IndexedClothSweptQuery = prepareIndexedClothSweptTree(clothFaces, margin)()(moment);
    const spans = wearer.start === wearer.end
      ? clothFaces.map((face) => prepareGarmentFaceSpan(moment, face, margin + guard))
      : undefined;
    const triangle: number[] = [0, 0, 0];
    let other: number = 0;
    function visit(i: number): void {
      if (spans?.[i]?.(triangle)) {
        report = { ...report, candidates: report.candidates + 1, intervals: report.intervals + 1 };
        return;
      }
      skinPair(clothFaces[i]!, triangle, i, other);
    }
    for (let j: number = 0; j < wearer.indices.length; j += 3) {
      triangle[0] = count + wearer.indices[j]!;
      triangle[1] = count + wearer.indices[j+1]!;
      triangle[2] = count + wearer.indices[j+2]!;
      other = j / 3;
      query(triangle, 0, visit);
    }
  } else if (wearer) inspect(bodyFaces, false);
  if (clothFaces.length > 1) inspect(clothFaces, true);
  if (!report.first) return { success: true, value: support ? { ...report, support } : report };
  return { ...refuseGeometry("measurement", "The proposed garment interval is unsafe or unresolved.",
    { path: "cloth", value: report.first, fix: "Keep the previous state and refine or correct the trial." }),
    value: report };
}
