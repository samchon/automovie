import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanError,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { humanBranches } from "./humanBranches";
import { humanCenterline } from "./humanCenterline";
import { humanObservationFrame } from "./humanObservationFrame";

/**
 * Construct a T-pose directly from registered landmarks in canonical metres.
 *
 * Parent-relative translation follows Momentum 2bca5d672cd6
 * momentum/character/skeleton_state.cpp:86–121 and
 * momentum/test/character/skeleton_state_test.cpp:470–508. Section X is
 * transverse and Y is tangent. Rebuild Z after exchanging forward and left.
 */
export function humanObservedSkeleton(
  observations: readonly IAutoMovieHumanInput.IObservation[],
): IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieHumanError, null> {
  return registeredPaths(observations, "T");
}

/** Internal kinematics projection. A partial path cannot supply a full rig or binding. */
export function humanObservedPaths(
  observations: readonly IAutoMovieHumanInput.IObservation[],
  joints: readonly AutoMovieHumanJointName[],
): IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieHumanError, null> {
  return registeredPaths(observations, "T", new Set(joints));
}

/** Retain the native bind station frames without publishing a second rest rig. */
export function humanBindPaths(
  observations: readonly IAutoMovieHumanInput.IObservation[],
): IAutoMovieResult<readonly IAutoMovieHumanSharedSkeleton.ILine[], IAutoMovieHumanError, null> {
  const paths: ReturnType<typeof registeredPaths> = registeredPaths(observations, "bind");
  return paths.success ? { success: true, value: paths.value.centerlines } : paths;
}

function registeredPaths(
  observations: readonly IAutoMovieHumanInput.IObservation[],
  posture: "bind" | "T",
  selected?: ReadonlySet<AutoMovieHumanJointName>,
): IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieHumanError, null> {
  const errors: IAutoMovieHumanError[] = [];
  const landmarks: Map<AutoMovieHumanJointName, ILandmark> = new Map();
  const bones: IAutoMovieHumanSharedSkeleton.IBone[] = [];
  const centerlines: IAutoMovieHumanSharedSkeleton.ILine[] = [];
  for (const [index, item] of observations.entries()) {
    const path: string = `$.observations.${index}`;
    const frame = humanObservationFrame(item.frame);
    if (!frame)
      errors.push(humanParameterError("constraint", path + ".frame", "left-up-forward-m or forward-up-left-mm", "Unknown observation frame."));
    if (item.posture !== posture)
      errors.push(humanParameterError("constraint", path + ".posture", posture, "Inconsistent observation posture."));
    if (!item.source.trim())
      errors.push(humanParameterError("constraint", path + ".source", "a measurement source", "Unattributed observation."));
    if (landmarks.has(item.joint))
      errors.push(humanParameterError("constraint", path + ".joint", "a unique joint", `Duplicate ${item.joint}.`));
    for (const key of ["center", "toward", "transverse"] as const) {
      const vector: IAutoMovieVector3 | undefined = item[key];
      if (vector === undefined) continue;
      const length: number = Math.hypot(vector.x, vector.y, vector.z);
      if (!Number.isFinite(length) || (key === "transverse" && length === 0))
        errors.push(humanParameterError("measurement", path + "." + key, "a finite observation", "Invalid landmark or direction."));
    }
    if (!frame) continue;
    landmarks.set(item.joint, {
      path,
      center: frame.point(item.center),
      toward: item.toward && frame.point(item.toward),
      transverse: item.transverse && frame.direction(item.transverse),
    });
  }
  humanBranches((region, side, parent, branch, endpoint): void => {
    const groups = selected === undefined ? branch :
      branch.map((group) => group.filter((joint) => selected.has(joint))).filter((group) => group.length);
    if (!groups.length) return;
    const end = branch[groups.length]?.[0] ?? endpoint;
    const id: AutoMovieHumanJointName = groups[0]![0]!;
    const points: Parameters<typeof humanCenterline>[0][number][] = [];
    for (const group of groups) {
      const first: AutoMovieHumanJointName = group[0]!;
      const landmark: ILandmark | undefined = landmarks.get(first);
      for (const joint of group) {
        const current: ILandmark | undefined = landmarks.get(joint);
        if (!current)
          errors.push(humanParameterError("constraint", "$.observations", joint, `Missing ${joint} centre.`));
        else if (landmark && !equal(current.center, landmark.center))
          errors.push(humanParameterError("constraint", current.path + ".center", first, "Coincident controls have different centres."));
      }
      if (landmark) points.push({ id: first, position: landmark.center, joints: group });
    }
    if (points.length !== groups.length) return;
    const start: ILandmark = landmarks.get(id)!;
    const last: ILandmark = landmarks.get(points[points.length - 1]!.joints[0]!)!;
    const tip: IAutoMovieVector3 | undefined = end ? landmarks.get(end)?.center : last.toward;
    if (!start.transverse)
      errors.push(humanParameterError("constraint", start.path + ".transverse", "a transverse datum", `Unknown ${id} phase.`));
    if (!tip && end && selected)
      errors.push(humanParameterError("constraint", "$.observations", end, `Missing ${end} frame reference for ${id}.`));
    if (!tip && !end)
      errors.push(humanParameterError("constraint", last.path + ".toward", "an endpoint", `Unknown ${id} endpoint.`));
    if (!start.transverse || !tip) return;
    points.push({ id: end ?? `${id}End`, position: tip, joints: [] });
    const stations: IAutoMovieHumanSharedSkeleton.IStation[] | null =
      humanCenterline(points, start.transverse);
    if (!stations) {
      errors.push(humanParameterError("constraint", start.path, "a directed non-reversing path", `Undefined ${id} frame.`));
      return;
    }
    centerlines.push({ id, region, side, stations });
    if (posture === "bind") return;
    let previous: AutoMovieHumanJointName | null = parent;
    for (const [i, group] of groups.entries()) {
      const station: IAutoMovieHumanSharedSkeleton.IStation = stations[i]!;
      const position: IAutoMovieVector3 = station.position;
      const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(station.transverse, station.tangent);
      for (const bone of group) {
        const origin: IAutoMovieVector3 | undefined = previous === null
          ? { x: 0, y: 0, z: 0 } : landmarks.get(previous)?.center;
        if (!origin) return;
        const target: IAutoMovieVector3 = bone === "leftFoot" || bone === "rightFoot"
          ? tip : stations[i + 1]!.position;
        const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(target, position);
        const translation: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(position, origin);
        const length: number = Math.hypot(delta.x, delta.y, delta.z);
        if (!Number.isFinite(length) || !Number.isFinite(Math.hypot(translation.x, translation.y, translation.z)))
          errors.push(humanParameterError("measurement", landmarks.get(bone)!.path, "finite segment dimensions", "Joint displacement overflow."));
        bones.push({
          bone, parent: previous, length,
          rest: {
            translation,
            rotation: AutoMovieGeometryQuaternion.identity(),
            scale: { x: 1, y: 1, z: 1 },
          },
          anatomicalToRest: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieGeometryMath.quaternionFromBasis(station.transverse, station.tangent, axis),
            scale: { x: 1, y: 1, z: 1 },
          },
        });
        previous = bone;
      }
    }
  });
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: { bones, centerlines, helpers: [] } };
}

function equal(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

interface ILandmark {
  readonly path: string;
  readonly center: IAutoMovieVector3;
  readonly toward: IAutoMovieVector3 | undefined;
  readonly transverse: IAutoMovieVector3 | undefined;
}
