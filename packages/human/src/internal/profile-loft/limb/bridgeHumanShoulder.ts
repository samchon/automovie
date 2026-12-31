import { AutoMovieGeometrySolidVector, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;
type Sign = 1 | -1;

/**
 * Keep a supported generator outside the trunk between two exposed
 * contacts. A root still entering the armhole has no first contact.
 * The opposite face, the seam, the acromion and the protected tape
 * terminate a run. The original taut skin bounds every outward move.
 *
 * @param span Maximum local correction in millimetres at the arm seam.
 * @param full Depth coordinate of the fully supported arm, where it
 * can move without moving the tape or passing onto the opposite face.
 * @param crossings Wall depths between exposed contacts, for the final
 * clearance after the bounds on face rotation have been applied.
 */
export function bridgeHumanShoulder(
  rows: Point[][],
  skin: tautHumanShoulder.ITaut,
  wall: (point: Point, sign: Sign) => number,
  span: number,
  full: (i: number, k: number, sign: Sign) => number | undefined,
  mark: (i: number, k: number) => void,
  crossings?: bridgeHumanShoulder.ICrossing[],
): Point[][] {
  let result: Point[][] | undefined;
  const distance: number[] = [];
  const gap: number[] = [];
  const limit: number[] = [];
  const shifts: number[] = [];
  for (const sign of [1, -1] as const) {
    for (let k = 0; k < rows[0]!.length; ++k) {
      let first: number = -1;
      for (let i = 1; i + 1 < rows.length; ++i) {
        const end: number | undefined = full(i, k, sign);
        const point: Point = rows[i]![k]!;
        if (end === undefined || point[1] >= skin.base || skin.seam(point) <= 0) {
          first = -1;
          continue;
        }
        const own: number = sign * (point[2] - skin.head[2]);
        const depth: number = wall(point, sign);
        if (!(own > 0 && depth > 0)) {
          first = -1;
          continue;
        }
        gap[i] = own - depth;
        if (first < 0) {
          if (gap[i]! > 0) first = i;
          continue;
        }
        distance[i] = (i === first + 1 ? 0 : distance[i - 1]!)
          + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, rows[i - 1]![k]!));
        if (gap[i]! <= 0) {
          limit[i] = Math.min(span, sign * (end - point[2]));
          continue;
        }
        if (i > first + 1) bridge(first, i, k, sign);
        first = i;
      }
    }
  }
  return result ?? rows;

  function bridge(first: number, last: number, k: number, sign: Sign): void {
    const length: number = distance[last]!;
    let peak: number = first + 1;
    for (let i = first + 1; i < last; ++i) {
      if (gap[i]! < 0) crossings?.push({ i, k, sign, wall: rows[i]![k]![2] - sign * gap[i]! });
      if (gap[i]! < gap[peak]!) peak = i;
    }
    const centre: number = distance[peak]!;
    if (!(gap[peak]! < 0 && centre > 0 && centre < length)) return;
    // A pair of cubics has zero slope at both guards and at the
    // greatest miss. Seek the smallest lift that clears every sample.
    // Bound the clearance by the actual miss and both exposed ends.
    const clearance: number = Math.min(-gap[peak]!, gap[first]!, gap[last]!);
    let required: number = 0;
    // A smoothstep climbs at most 1.5 times its mean slope.
    let available: number = Math.min(centre, length - centre) / 1.5;
    for (let i = first + 1; i < last; ++i) {
      const weight: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(i <= peak ? 0 : length, centre, distance[i]!);
      if (!(weight > 0)) return;
      shifts[i] = weight;
      required = Math.max(required, -gap[i]! / weight);
      available = Math.min(available, limit[i]! / weight);
    }
    // Give up spare clearance before abandoning an otherwise feasible
    // bridge. An unsupported run retains its original intersection.
    if (available < required) return;
    let lift = Math.min(required + clearance, available);
    for (let i = first + 1; i < last; ++i) {
      const [x, y, z] = rows[i]![k]!;
      const rate = sign * shifts[i]!;
      const past = skin.seam([x, y, z + rate * lift]);
      if (past > 0) continue;
      const room = skin.seam([x, y, z + rate * required]);
      if (!(room > 0)) return;
      // The seam is a plane. Keep half the spare distance between
      // clearing the trunk and reaching that plane on a tilted arm.
      lift = required + 0.5 * (lift - required) * room / (room - past);
    }
    result ??= rows.slice();
    for (let i = first + 1; i < last; ++i) {
      const [x, y, z] = rows[i]![k]!;
      if (result[i] === rows[i]) result[i] = rows[i]!.slice();
      result[i]![k] = [x, y, z + sign * lift * shifts[i]!];
      mark(i, k);
    }
  }
}

export namespace bridgeHumanShoulder {
  /** Signed face and fixed trunk coordinate along an arm generator. */
  export interface ICrossing {
    readonly i: number;
    readonly k: number;
    readonly sign: Sign;
    readonly wall: number;
  }
}
