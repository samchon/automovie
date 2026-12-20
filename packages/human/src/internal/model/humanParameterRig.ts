import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBodyLawPrepare } from "../body-anatomy/body-law/humanBodyLawPrepare";
import { humanCanonicalBodyStations } from "../canonical-body/canonical-body/humanCanonicalBodyStations";
import { HUMAN_PARAMETER_FIELDS } from "../parameter-resolution/HUMAN_PARAMETER_FIELDS";
import { humanBindPaths } from "./humanBindPaths";
import { humanFinding } from "./humanFinding";
import { humanObservedSkeleton } from "./humanObservedSkeleton";
import { humanResult } from "./humanResult";

type IRig = Required<Pick<IAutoMovieModelProducts.ISkinPreparation, "skeleton" | "bind">>;
type IPoint = IAutoMovieVector3;
type IObservation = IAutoMovieHumanInput.IObservation;

// A generated subject has one native calibration. The T drawing straightens
// those same stations. An incomplete survey must never enter this branch.
export function humanParameterRig(
  parameters: Omit<IAutoMovieHumanParameters, "pose">,
): IAutoMovieResult<IRig, ReturnType<typeof humanFinding>, null> {
  const producer = "human.skeleton";
  const errors: ReturnType<typeof humanFinding>[] = [];
  const keys = Object.keys(HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields) as (keyof IAutoMovieHumanBodyAnatomy)[];
  for (const key of keys)
    if (parameters.body.anatomy[key] === undefined)
      errors.push(humanFinding(producer, "unsupported", ["parameters", "body", "anatomy", key],
        "an observed or survey-resolved measurement", `No registered value for ${key}.`));
  for (const key of ["hands", "feet"] as const)
    if (!parameters.extremities?.[key])
      errors.push(humanFinding(producer, "unsupported", ["parameters", "extremities", key],
        "independent left and right measurements", `Missing ${key} for the distal joints.`));
  if (errors.length) return { success: false, value: null, errors };

  const source = humanBodyLawPrepare(parameters);
  if (!source.success) return {
    success: false, value: null,
    errors: source.errors.map((error) => ({
      ...humanFinding(producer, "unsupported", ["parameters"], error.expected, error.reason, error.path),
      fix: error.fix,
    })),
  };
  const { bones } = source.value.anatomy;
  function metres([x, y, z]: AutoMovieVector3Tuple): IPoint {
    return { x: x / 1000, y: y / 1000, z: z / 1000 };
  }
  const rest = humanCanonicalBodyStations(bones.map(({ bone, parent, position, toward }) => ({
    bone, parent, position: metres(position), tip: metres(toward),
    // The calibration foot frame places both heel planes at native Y = 0.
    ...(bone.endsWith("Foot") ? { heel: { y: 0 } } : {}),
  })));
  const native: IObservation[] = [];
  const canonical: IObservation[] = [];
  for (const { bone, position, toward } of bones) {
    const joint = bone as AutoMovieHumanJointName;
    // The sagittal plane defines lateral for trunk and leg paths. In the
    // outstretched hands use the dorsal direction, pulled back to native
    // through the same rotation that pronates and extends each finger.
    const transverse: IPoint = /Shoulder|ThumbMetacarpal|(Index|Middle|Ring|Little)Proximal/.test(bone)
      ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    const phase = Q.rotateVector(Q.inverse(rest.turnOf.get(bone)!), transverse);
    const common = { joint, source: "Human neutral calibration" };
    native.push({
      ...common, posture: "bind", frame: "forward-up-left-mm",
      center: { x: position[0], y: position[1], z: position[2] },
      toward: { x: toward[0], y: toward[1], z: toward[2] },
      transverse: { x: phase.z, y: phase.y, z: phase.x },
    });
    canonical.push({
      ...common, posture: "T", frame: "left-up-forward-m",
      center: rest.position.get(bone)!, toward: rest.tip.get(bone)!, transverse,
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
      const rotation = Q.multiply(rest.turnOf.get(entry.bone)!, M.quaternionFromBasis(x, y, V.cross(x, y)));
      return { ...entry, anatomicalToRest: { ...entry.anatomicalToRest, rotation } };
    }),
  };
  return { success: true, value: { skeleton, bind: bind.value } };
}
