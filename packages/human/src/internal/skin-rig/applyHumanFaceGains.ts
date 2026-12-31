import type { IAutoMovieHumanFace, IAutoMovieMeshMorphTarget } from "@automovie/interface";

import { matchHumanShapes } from "./matchHumanShapes";
import { nameHumanAcross } from "./nameHumanAcross";
import { readHumanGain } from "./readHumanGain";
import { reflectHumanShape } from "./reflectHumanShape";

/** Scale each motion by the declared gain before reconciling mirrored solves. */
export function applyHumanFaceGains(
  carried: IAutoMovieMeshMorphTarget[],
  gains: IAutoMovieHumanFace["gains"],
  partners: Int32Array,
  least: number,
): void {
  const right = new Map<string, IAutoMovieMeshMorphTarget>();
  for (const [i, target] of carried.entries()) {
    const gain: number = readHumanGain(gains, target.name);
    const scaled = gain === 1 ? target : {
      ...target,
      positions: Array.from(target.positions, (shift: number) => gain * shift),
    };
    carried[i] = scaled;
    if (target.name.endsWith("Right") && !right.has(target.name))
      right.set(target.name, scaled);
  }
  for (const [i, target] of carried.entries()) {
    if (!target.name.endsWith("Left")) continue;
    const other = right.get(nameHumanAcross(target.name));
    // A gain difference is deliberate even when smaller than a stored shift.
    if (other && readHumanGain(gains, other.name) === readHumanGain(gains, target.name) &&
      matchHumanShapes(other, target, partners, least)) {
      const across = reflectHumanShape(other, partners);
      if (!across) continue;
      // A positional tolerance in metres says nothing about a normal.
      if (across.normals !== null || (target.normals !== null && target.normals !== undefined)) {
        if (!across.normals || !target.normals || across.indices.length !== target.indices!.length ||
            across.normals.length !== target.normals.length ||
            !across.indices.every((vertex, row) => vertex === target.indices![row]) ||
            !across.normals.every((value, axis) => value === target.normals![axis])) continue;
      }
      carried[i] = { ...target, ...across };
    }
  }
}
