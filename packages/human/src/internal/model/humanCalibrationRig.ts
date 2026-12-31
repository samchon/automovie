import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanCalibrationBone } from "../../typings/IAutoMovieHumanCalibrationBone";
import { humanCanonicalBodyStations } from "../canonical-body/canonical-body/humanCanonicalBodyStations";
import { HUMAN_BOUND_MEASURES } from "./HUMAN_BOUND_MEASURES";
import { humanBindPaths } from "./humanBindPaths";
import { humanBranches } from "./humanBranches";
import { humanFinding } from "./humanFinding";
import { humanObservedSkeleton } from "./humanObservedSkeleton";
import { humanResult } from "./humanResult";

/** Carry one neutral anatomical calibration into paired native and T frames. */
export function humanCalibrationRig(
  bones: readonly IAutoMovieHumanCalibrationBone[],
  producer: string,
): IAutoMovieResult<{
  skeleton: IAutoMovieHumanSharedSkeleton;
  bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];
  canonical: readonly IObservation[];
  native: readonly IObservation[];
}, ReturnType<typeof humanFinding>, null> {
  function metres([x, y, z]: AutoMovieVector3Tuple): IPoint {
    return { x: x / 1000, y: y / 1000, z: z / 1000 };
  }
  const rest = humanCanonicalBodyStations(bones.map((
    { bone, parent, position, toward },
  ) => ({
    bone, parent, position: metres(position), tip: metres(toward),
    // The calibration foot frame places both heel planes at native Y = 0.
    ...(HUMAN_BOUND_MEASURES[bone as AutoMovieHumanJointName] === "foot" ? { heel: { y: 0 } } : {}),
  })));
  const outstretched: Set<AutoMovieHumanJointName> = new Set();
  humanBranches((region, _side, _parent, stations): void => {
    if (region === "arm" || region === "finger")
      outstretched.add(stations[0]![0]!);
  });
  const native: IObservation[] = [];
  const canonical: IObservation[] = [];
  for (const { bone, position, toward } of bones) {
    const joint = bone as AutoMovieHumanJointName;
    // The sagittal plane defines lateral for trunk and leg paths. In the
    // outstretched hands use the dorsal direction, pulled back to native
    // through the same rotation that pronates and extends each finger.
    const transverse: IPoint = outstretched.has(joint)
      ? { x: 0, y: 1, z: 0 }
      : { x: 1, y: 0, z: 0 };
    const phase = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rest.turnOf.get(bone)!), transverse);
    const common = { joint, source: "Human neutral calibration" };
    native.push({
      ...common,
      posture: "bind",
      frame: "forward-up-left-mm",
      center: { x: position[0], y: position[1], z: position[2] },
      toward: { x: toward[0], y: toward[1], z: toward[2] },
      transverse: { x: phase.z, y: phase.y, z: phase.x },
    });
    canonical.push({
      ...common,
      posture: "T",
      frame: "left-up-forward-m",
      center: rest.position.get(bone)!,
      toward: rest.tip.get(bone)!,
      transverse,
    });
  }
  const bind = humanResult(producer, humanBindPaths(native));
  const rig = humanResult(producer, humanObservedSkeleton(canonical));
  if (!bind.success || !rig.success) return {
    success: false, value: null,
    errors: [...(bind.success ? [] : bind.errors), ...(rig.success ? [] : rig.errors)],
  };
  const stations = new Map<AutoMovieHumanJointName, IAutoMovieHumanSharedSkeleton.IStation>();
  for (const line of bind.value)
    for (const station of line.stations)
      for (const joint of station.joints) stations.set(joint, station);
  // Parallel transport along the T path alone loses forearm roll. Compose
  // each actual change of posture with the matching native section basis.
  const skeleton: IAutoMovieHumanSharedSkeleton = {
    ...rig.value,
    bones: rig.value.bones.map((entry) => {
      const { transverse: x, tangent: y } = stations.get(entry.bone)!;
      const rotation = AutoMovieGeometryQuaternion.multiply(
        rest.turnOf.get(entry.bone)!,
        AutoMovieGeometryMath.quaternionFromBasis(x, y, AutoMovieGeometryVector3.cross(x, y)),
      );
      return {
        ...entry,
        anatomicalToRest: { ...entry.anatomicalToRest, rotation },
      };
    }),
  };
  return {
    success: true,
    value: { skeleton, bind: bind.value, canonical, native },
  };
}
type IPoint = IAutoMovieVector3;

type IObservation = IAutoMovieHumanInput.IObservation;
