import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanInput,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_RIDING_JOINTS } from "./HUMAN_RIDING_JOINTS";
import { humanBranches } from "./humanBranches";
import { humanFinding } from "./humanFinding";

type Joint = AutoMovieHumanJointName;
type Point = IAutoMovieVector3;
const ZERO = AutoMovieGeometryVector3.create(0, 0, 0);

/** Compose parent-relative rest translations once, before either drawing. */
export function humanBoneObservations(
  rows: readonly IAutoMovieHumanInput.IBone[],
  posture: "T" | "bind",
): IAutoMovieResult<readonly IAutoMovieHumanInput.IObservation[], ReturnType<typeof humanFinding>, null> {
  const errors: ReturnType<typeof humanFinding>[] = [];
  const indices = new Map<Joint, number>();
  const centers = new Map<Joint, Point>();
  const observations: IAutoMovieHumanInput.IObservation[] = [];
  function refuse(
    path: (string | number)[],
    expected: string,
    reason: string,
  ): void {
    errors.push(
      humanFinding(
        "human.skeleton",
        "range",
        ["bones", posture, ...path],
        expected,
        reason,
      ),
    );
  }
  for (const [index, row] of rows.entries()) {
    if (!row || typeof row.joint !== "string") {
      refuse([index, "joint"], "a named anatomical station", "Missing joint.");
      continue;
    }
    if (indices.has(row.joint))
      refuse([index, "joint"], "one station per pivot", `Duplicate ${row.joint}.`);
    else indices.set(row.joint, index);
    if (typeof row.source !== "string" || !row.source.trim())
      refuse([index, "source"], "an anatomical source", "Unattributed bone.");
    if (row.length <= 0)
      refuse([index, "length"], "a finite positive length in metres", "Invalid bone length.");
    if (AutoMovieGeometryVector3.equals(row.direction, ZERO))
      refuse([index, "direction"], "a finite nonzero direction", "Missing or degenerate bone direction.");
  }
  if (errors.length) return { success: false, value: null, errors };
  humanBranches((_region, _side, parent, groups, end) => {
    let center: Point | undefined;
    for (const [slot, group] of groups.entries()) {
      // Of coincident controls the one with a channel names the station.
      const joint = (group.find((name) => !(name in HUMAN_RIDING_JOINTS)) ?? group[0])!;
      const index = indices.get(joint);
      if (index === undefined) {
        refuse([], `a directed station for ${joint}`, "Incomplete anatomical path.");
        center = undefined;
        continue;
      }
      indices.delete(joint);
      const { offset, direction, length, transverse, source } = rows[index]!;
      const axis = AutoMovieGeometryVector3.normalize(direction);
      if (!slot) {
        center = centers.get(joint);
        if (!transverse || AutoMovieGeometryVector3.equals(AutoMovieGeometryVector3.cross(axis, transverse), ZERO))
          refuse([index, "transverse"], "a transverse datum independent of the path", "Undefined anatomical frame.");
        if (!center) {
          const origin = parent === null ? ZERO : centers.get(parent);
          if (!offset)
            refuse([index, "offset"], "a branch origin", `Missing offset for ${joint}.`);
          if (origin && offset) {
            center = AutoMovieGeometryVector3.add(origin, offset);
            // Detect overflow when composing the parent and branch translations.
            if (overflowed(center)) {
              refuse([index, "offset"], "a finite parent-relative offset", "Invalid branch origin.");
              center = undefined;
            }
          }
        } else if (offset)
          refuse([index, "offset"], "only the preceding endpoint", `${joint} already follows its parent.`);
      } else {
        if (offset)
          refuse([index, "offset"], "only the preceding endpoint", "A continuation cannot override its parent length.");
        if (transverse)
          refuse([index, "transverse"], "a datum at the branch start only", "The path transports its initial frame.");
      }
      if (!center) continue;
      const toward: Point = AutoMovieGeometryVector3.addScaled(center, axis, length);
      // Detect overflow of the scaled displacement added to the origin.
      if (overflowed(toward) || AutoMovieGeometryVector3.equals(toward, center)) {
        refuse([index, "length"], "a representable segment", "The endpoint overflows or coincides with its origin.");
        center = undefined;
        continue;
      }
      for (const control of group) {
        centers.set(control, center);
        observations.push({
          source, joint: control, posture, frame: "left-up-forward-m",
          center, toward, ...(transverse ? { transverse } : {}),
        });
      }
      center = toward;
    }
    if (end && center) centers.set(end, center);
  });
  for (const index of indices.values())
    refuse([index, "joint"], "one anatomical station per pivot", "Unknown or coincident control.");
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: observations };
}

function overflowed(v: Point): boolean {
  return Math.abs(v.x) === Infinity ||
    Math.abs(v.y) === Infinity ||
    Math.abs(v.z) === Infinity;
}
