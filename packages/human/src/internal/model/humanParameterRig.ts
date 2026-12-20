import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawSourcesFromDefinition } from "../body-anatomy/body-law/humanBodyLawSourcesFromDefinition";
import { humanCanonicalFeet } from "../canonical-body/canonical-bind/humanCanonicalFeet";
import { humanCanonicalBodyDimensions } from "../canonical-body/canonical-body/humanCanonicalBodyDimensions";
import { humanBodyLawPrepare } from "../body-anatomy/body-law/humanBodyLawPrepare";
import { humanCanonicalBodyStations } from "../canonical-body/canonical-body/humanCanonicalBodyStations";

import { humanBindPaths } from "./humanBindPaths";
import { humanFinding } from "./humanFinding";
import { humanObservedSkeleton } from "./humanObservedSkeleton";
import { humanResult } from "./humanResult";

type IRig = Required<Pick<IAutoMovieModelProducts.ISkinPreparation, "skeleton" | "bind">> & {
  measures: IAutoMovieHumanBodyMeasures;
  observations: readonly IObservation[];
};
type IPoint = IAutoMovieVector3;
type IObservation = IAutoMovieHumanInput.IObservation;

// A generated subject has one native calibration. The T drawing straightens
// those same stations. Keep missing tapes out of the observation record.
export function humanParameterRig(
  parameters: Omit<IAutoMovieHumanParameters, "pose">,
): IAutoMovieResult<IRig, ReturnType<typeof humanFinding>, null> {
  const producer = "human.skeleton";
  const errors: ReturnType<typeof humanFinding>[] = [];
  for (const key of ["sex", "stature"] as const)
    if (parameters.body.anatomy[key] === undefined)
      errors.push(humanFinding(producer, "unsupported", ["parameters", "body", "anatomy", key],
        "an observed or survey-resolved measurement", `No registered value for ${key}.`));
  for (const key of ["hands", "feet"] as const)
    if (!parameters.extremities?.[key])
      errors.push(humanFinding(producer, "unsupported", ["parameters", "extremities", key],
        "independent left and right measurements", `Missing ${key} for the distal joints.`));
  if (errors.length) return { success: false, value: null, errors };

  try {
    return calibrate(parameters, producer);
  } catch (error) {
    return {
      success: false, value: null,
      errors: [humanFinding(producer, "unsupported", ["parameters"],
        "compatible body measurements", error instanceof Error ? error.message : "Cannot calibrate the body.")],
    };
  }
}

function calibrate(
  parameters: Omit<IAutoMovieHumanParameters, "pose">,
  producer: string,
): IAutoMovieResult<IRig, ReturnType<typeof humanFinding>, null> {
  // Resolve optional sites once, after admission and any declared survey.
  // Original caliper presence controls the choice of trunk section.
  const definition = humanBodyAnatomyPrepare(parameters);
  const sources = humanBodyLawSourcesFromDefinition(definition);
  const source = humanBodyLawPrepare(parameters, sources);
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
  const dimensions = humanCanonicalBodyDimensions(definition, sources, {
    bones, stature: sources.stature, ...humanCanonicalFeet(sources, sources.limbRest()),
  }, 1 / 1000, "resolved");
  // Straightening restores the feet's native orientation. Apply the same
  // ankle translation to the measured heel and ball planes.
  const observations = dimensions.map((bone, index): IObservation => {
    const station = canonical[index]!;
    const translate = (v: IPoint): IPoint => ({
      x: station.center.x + (v.z - bone.position.z),
      y: station.center.y + (v.y - bone.position.y),
      z: station.center.z + (v.x - bone.position.x),
    });
    return {
      ...station, radius: bone.radius,
      ...(bone.section ? { section: bone.section } : {}),
      ...(bone.wristRadius === undefined ? {} : { wristRadius: bone.wristRadius }),
      ...(bone.heel ? { foot: {
        heel: translate(bone.heel),
        heelMiddle: translate(bone.heelMiddle!),
        ballMiddle: translate(bone.ballMiddle!),
        heelBreadth: bone.heelBreadth!,
        ballBreadth: bone.ballBreadth!,
      } } : {}),
    };
  });
  return { success: true, value: { skeleton, bind: bind.value, measures: definition.measures, observations } };
}
