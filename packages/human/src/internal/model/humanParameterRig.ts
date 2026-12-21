import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanHeadLane,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkSolver,
  IAutoMovieHumanTrunkState,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanShoulderDatumCreate } from "../arm/shoulder-datum/humanShoulderDatumCreate";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawSourcesFromDefinition } from "../body-anatomy/body-law/humanBodyLawSourcesFromDefinition";
import { humanCanonicalFeet } from "../canonical-body/canonical-bind/humanCanonicalFeet";
import { humanCanonicalBodyDimensions } from "../canonical-body/canonical-body/humanCanonicalBodyDimensions";
import { humanHeadMedianProfileProfileAt } from "../head/head-median-profile/humanHeadMedianProfileProfileAt";
import { humanHeadNeckScalarsAxis } from "../head/head-neck-scalars/humanHeadNeckScalarsAxis";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head/head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanSkeletonLawBody } from "../kinematics/skeleton-law/humanSkeletonLawBody";
import { humanSkeletonLawComplete } from "../kinematics/skeleton-law/humanSkeletonLawComplete";
import { humanTrunkKeysColumn } from "../trunk/trunk-keys/humanTrunkKeysColumn";
import { humanTrunkSolverContext } from "../trunk/trunk-solver/humanTrunkSolverContext";
import { humanTrunkSolverConverge } from "../trunk/trunk-solver/humanTrunkSolverConverge";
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

type IRig = Required<Pick<IAutoMovieModelProducts.ISkinPreparation, "skeleton" | "bind">> & {
  measures: IAutoMovieHumanBodyMeasures;
  observations: readonly IObservation[];
};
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
      success: false, value: null,
      errors: [humanFinding(producer, "unsupported", ["parameters"],
        "compatible body measurements", error instanceof Error ? error.message : "Cannot calibrate the body.")],
    };
  }
}

function mapGeometryErrors(
  errors: readonly IAutoMovieGeometryError[],
  producer: string,
): IAutoMovieResult.IFailure<null, ReturnType<typeof humanFinding>> {
  return {
    success: false,
    value: null,
    errors: errors.map((error) => ({
      ...humanFinding(producer, "unsupported", ["parameters"], error.expected, error.reason, error.path),
      fix: error.fix,
    })),
  };
}

function calibrate(
  parameters: humanParameterRig.IInput,
  producer: string,
): IAutoMovieResult<IRig, ReturnType<typeof humanFinding>, null> {
  // Resolve optional sites once, after admission and any declared survey.
  // Original caliper presence controls the choice of trunk section.
  // Compute only the trunk spine axis, body joints and head/eye landmarks
  // needed by the skeleton law, skipping unused head surface/caliper/ear
  // construction and trunk surface reliefs.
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
  const sources = humanBodyLawSourcesFromDefinition(definition);
  const admitted = sources.common();
  if (!admitted.success) return mapGeometryErrors(admitted.errors, producer);
  const boundary = sources.neckBoundary();
  if (!boundary.success) return mapGeometryErrors(boundary.errors, producer);

  const fixed: IAutoMovieHumanTrunkSolver.IFixed = {
    inputs: sources.trunkInputs,
    stature: sources.stature,
    crotch: sources.limbs.crotch,
    neckBoundary: boundary.value.seat,
    rawNeck: sources.neckRaw,
  };
  const ctx: IAutoMovieHumanTrunkContext = humanTrunkSolverContext(fixed);
  const st: IAutoMovieHumanTrunkState = humanTrunkSolverConverge(fixed);
  const col: IAutoMovieHumanTrunkColumn.IColumn = humanTrunkKeysColumn(ctx, st);
  const { shoulder, glenohumeral } = humanShoulderDatumCreate(
    sources.trunkInputs,
    sources.stature,
    ctx.seat.side,
    st.shoulderZ,
  );
  const axis: [number, number][] = Array.from(
    { length: 65 },
    (_: unknown, i: number): [number, number] => {
      const y: number = ctx.fixed.crotch + (i / 64) * (ctx.seat.y - ctx.fixed.crotch);
      const s: IAutoMovieHumanTrunkSection = col.at(y);
      return [y, (s.front + s.back) / 2];
    },
  );

  const actual = admitted.value;
  const plan: IAutoMovieHumanHeadLayout = actual.pose.neck.layout;
  const tragion: number = actual.pose.places.tragion!;
  const neckBase = humanHeadNeckScalarsAxis(plan.neck).point(actual.neckSource.bottom[1]);
  const body = humanSkeletonLawBody(
    { stature: sources.stature, diagnostics: sources.diagnostics },
    {
      arms: sources.limbs.arms,
      feet: sources.limbs.feet,
      legs: sources.limbs.legs,
      trunk: {
        crotch: sources.limbs.crotch,
        shoulder,
        glenohumeral,
        axis,
      },
      sex: definition.measures.sex,
      limbs: sources.limbRest(),
      neckBase,
      neckRadius: plan.neck.radius,
    },
  );
  if (!body.success) return mapGeometryErrors(body.errors, producer);

  const face: IAutoMovieHumanHeadPrior.IFace = HUMAN_HEAD_PRIOR_PRIOR.face;
  const seat: number =
    humanHeadMedianProfileProfileAt(plan, plan.nasion) -
    face.eyeRecess * plan.scale;
  const eyes: IAutoMovieHumanEyeSeat[] = (["left", "right"] as const).map(
    (side: "left" | "right"): IAutoMovieHumanEyeSeat => ({
      side,
      centre: [
        seat - face.marginForward * plan.scale,
        plan[side].pupilHeight,
        (side === "left" ? 1 : -1) * plan[side].place,
      ],
      radius: face.radius * plan.scale,
    }),
  );
  const upperSupport = actual.upperSupport;
  if (upperSupport === undefined)
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          producer,
          "unsupported",
          ["parameters", "head"],
          "an upper support axis",
          "Missing upper support axis from common head placement.",
        ),
      ],
    };
  const head: Pick<IAutoMovieHumanHeadLane.IOutput, "skeleton" | "eyes"> = {
    eyes,
    skeleton: {
      neckBase,
      occiput: upperSupport.part.axis.at(tragion).origin,
      crown: upperSupport.part.axis.at(plan.vertex).origin,
      neckRadius: plan.neck.radius,
    },
  };
  const { bones } = humanSkeletonLawComplete(body.value, head, sources.stature);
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
