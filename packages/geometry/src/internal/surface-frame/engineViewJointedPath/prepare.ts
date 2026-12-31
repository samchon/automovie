import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryAxisDirection } from "../../../geometry/primitive/AutoMovieGeometryAxisDirection";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import {
  atan2Binary64,
  hypotBinary64,
} from "../../binary64/binary64Operations";
import { missGeometry } from "../../geometry-result/missGeometry";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { integrate } from "./integrate";

/**
 * Prepare segment lengths, unit directions and turns in millimetres.
 *
 * A wrong count of half lengths is reported with every broken separation, then
 * every broken corner, then every overrun segment. An overflowing arclength
 * returns its diagnostic.
 */
export function prepare(
  centres: readonly AutoMovieVector3Tuple[],
  halves: readonly number[],
): IAutoMovieResult<IAutoMovieViewJointedPath.IPath, IAutoMovieGeometryError, null> {
  const m: number = centres.length;
  if (m < 2)
    return refuseGeometry("surface", `${m} centres, at least two needed`, {
      path: "$input.centres",
      value: m,
    });
  const errors: IAutoMovieGeometryError[] = [];
  if (halves.length !== m - 2)
    errors.push(missGeometry("surface", `${halves.length} half lengths for ${m - 2} interior centres`, {
      path: "$input.halves",
      value: halves.length,
    }));
  const directions: AutoMovieVector3Tuple[] = [];
  const lengths: number[] = [];
  for (let i: number = 0; i + 1 < m; i++) {
    const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      centres[i + 1]!,
      centres[i]!,
    );
    const l: number = hypotBinary64(d[0], d[1], d[2]);
    // The upper bound detects overflow of this code's own separation
    // arithmetic, not an invalid input.
    if (l === Infinity || l <= 0) {
      errors.push(missGeometry("surface", `centres ${i} and ${i + 1} have no positive separation without overflow`, {
        path: `$input.centres[${i + 1}]`,
        value: centres[i + 1],
      }));
      continue;
    }
    directions.push(AutoMovieGeometryAxisDirection.unit(d, l));
    lengths.push(l);
  }
  if (errors.length !== 0) return { success: false, value: null, errors };

  // Full-turn displacement determines the symmetric setback on both segments.
  const turns: IAutoMovieViewJointedPath.ITurn[] = [];
  for (let i: number = 1; i + 1 < m; i++) {
    const h: number = halves[i - 1]!;
    const a: AutoMovieVector3Tuple = directions[i - 1]!;
    const b: AutoMovieVector3Tuple = directions[i]!;
    const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(a, b);
    const ln: number = hypotBinary64(n[0], n[1], n[2]);
    const angle: number = atan2Binary64(
      ln,
      AutoMovieGeometrySolidVector.dot(a, b),
    );
    const opposite: boolean = angle >= Math.PI - 1e-9;
    if (opposite)
      errors.push(missGeometry("surface", `segments ${i - 1} and ${i} are opposite`, {
        path: `$input.centres[${i}]`,
        value: centres[i],
      }));
    if (h < 0 || (angle > 0 && h === 0))
      errors.push(missGeometry("surface", `half length ${h} at centre ${i} must be nonnegative, and positive for a nonzero turn`, {
        path: `$input.halves[${i - 1}]`,
        value: h,
      }));
    else if (!opposite) turns.push(turnAt(i, h, a, b, n, ln, angle));
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  for (let i: number = 0; i + 1 < m; i++) {
    const before: number = i >= 1 ? turns[i - 1]!.setback : 0;
    const after: number = i + 1 < m - 1 ? turns[i]!.setback : 0;
    if (before + after >= lengths[i]!)
      errors.push(missGeometry("surface", `the turns' set-backs ${before} and ${after} overrun segment ${i} of length ${lengths[i]}`, {
        path: "$input.halves",
        value: halves,
      }));
  }
  if (errors.length !== 0) return { success: false, value: null, errors };

  // The same setback/turn lengths date each turn in physical arclength.
  let s: number = 0;
  for (let i: number = 0; i < turns.length; i++) {
    const t: IAutoMovieViewJointedPath.ITurn = turns[i]!;
    const previous: number = i >= 1 ? turns[i - 1]!.setback : 0;
    s += lengths[i]! - previous - t.setback;
    t.start = s;
    s += 2 * t.half;
    // Detects overflow of this code's own arclength sum, not an invalid
    // input.
    if (s === Infinity)
      return refuseGeometry("surface", `path arclength through centre ${t.centre} exceeds the station range`);
  }
  const tail: number =
    lengths[lengths.length - 1]! - (turns[turns.length - 1]?.setback ?? 0);
  // Detects overflow of this code's own arclength sum, not an invalid input.
  if (s + tail === Infinity)
    return refuseGeometry("surface", `path arclength at the last centre ${m - 1} exceeds the station range`);
  return { success: true, value: { directions, lengths, turns } };
}

/** Give an admitted corner its axis and the setback of its full displacement. */
function turnAt(
  centre: number,
  half: number,
  before: AutoMovieVector3Tuple,
  after: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  normalNorm: number,
  angle: number,
): IAutoMovieViewJointedPath.ITurn {
  const { add, dot } = AutoMovieGeometrySolidVector;
  const turn: IAutoMovieViewJointedPath.ITurn = {
    centre,
    half: angle === 0 ? 0 : half,
    angle,
    axis:
      normalNorm > 0
        ? AutoMovieGeometryAxisDirection.unit(normal, normalNorm)
        : [0, 0, 0],
    setback: angle === 0 ? 0 : half,
    start: 0,
  };
  if (angle > 0) {
    const displacement: AutoMovieVector3Tuple = integrate(before, turn, 2 * half);
    const bisector: AutoMovieVector3Tuple = add(before, after);
    turn.setback = dot(displacement, bisector) / dot(bisector, bisector);
  }
  return turn;
}
