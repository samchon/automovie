import type {
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../body-anatomy/body-sources/humanBodySourcesCreate";
import { humanCanonicalBindFromSources } from "../canonical-body/canonical-bind/humanCanonicalBindFromSources";
import { humanCanonicalBodyDimensions } from "../canonical-body/canonical-body/humanCanonicalBodyDimensions";
import type { IHumanParameterRig } from "./IHumanParameterRig";
import { humanCalibrationRig } from "./humanCalibrationRig";
import { humanFinding } from "./humanFinding";

export namespace humanParameterRig {
  export interface IInput {
    readonly body: IAutoMovieHumanParameters["body"];
    readonly head: Omit<IAutoMovieHumanParameters["head"], "earPair"> & {
      readonly earPair?: IAutoMovieHumanParameters["head"]["earPair"];
    };
    readonly extremities?: IAutoMovieHumanParameters["extremities"];
  }
}

type IRig = IHumanParameterRig;
type IPoint = IAutoMovieVector3;
type IObservation = IAutoMovieHumanInput.IObservation;

// A generated subject has one native calibration. The T drawing straightens
// those same stations. Keep missing tapes out of the observation record.
export function humanParameterRig(
  parameters: humanParameterRig.IInput,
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
      success: false,
      value: null,
      errors: [
        humanFinding(
          producer,
          "unsupported",
          ["parameters"],
          "compatible body measurements",
          error instanceof Error ? error.message : "Cannot calibrate the body.",
        ),
      ],
    };
  }
}

function calibrate(
  parameters: humanParameterRig.IInput,
  producer: string,
): IAutoMovieResult<IRig, ReturnType<typeof humanFinding>, null> {
  // Resolve optional sites once, after admission and any declared survey.
  // The stock bind and this calibration place the same joints.
  const fullParameters: IAutoMovieHumanParameters = {
    body: parameters.body,
    head: {
      ...parameters.head,
      earPair:
        parameters.head.earPair ??
        ({ left: {}, right: {} } as IAutoMovieHumanParameters["head"]["earPair"]),
    },
    ...(parameters.extremities === undefined
      ? {}
      : { extremities: parameters.extremities }),
  };
  const definition = humanBodyAnatomyPrepare(fullParameters);
  const sources = humanBodySourcesCreate(definition);
  const anatomy = humanCanonicalBindFromSources(sources);
  const calibrated = humanCalibrationRig(anatomy.bones, producer);
  if (!calibrated.success) return calibrated;
  const { skeleton, bind, canonical } = calibrated.value;
  const dimensions = humanCanonicalBodyDimensions(
    definition,
    sources,
    anatomy,
    1 / 1000,
    "resolved",
  );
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
  return {
    success: true,
    value: { skeleton, bind, measures: definition.measures, observations },
  };
}
