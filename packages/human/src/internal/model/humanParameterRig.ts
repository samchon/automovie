import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawSourcesFromDefinition } from "../body-anatomy/body-law/humanBodyLawSourcesFromDefinition";
import { humanCanonicalFeet } from "../canonical-body/canonical-bind/humanCanonicalFeet";
import { humanCanonicalBodyDimensions } from "../canonical-body/canonical-body/humanCanonicalBodyDimensions";
import { humanBodyLawPrepare } from "../body-anatomy/body-law/humanBodyLawPrepare";
import { humanCalibrationRig } from "./humanCalibrationRig";
import { humanFinding } from "./humanFinding";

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
  const calibrated = humanCalibrationRig(bones, producer);
  if (!calibrated.success) return calibrated;
  const { skeleton, bind, canonical } = calibrated.value;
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
  return { success: true, value: { skeleton, bind, measures: definition.measures, observations } };
}
