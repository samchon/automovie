import type { AutoMovieHumanPoseProjectionEvaluator, IAutoMovieHumanBindBone, IAutoMovieHumanBodyCalibration, IAutoMovieHumanFootSurface, IAutoMovieHumanJointCentres, IAutoMovieHumanNeckSurface, IAutoMovieHumanNeutral, IAutoMovieHumanParameters, IAutoMovieHumanPoseEvaluator, IAutoMovieHumanPoseProjection, IAutoMovieHumanPreparedKinematics, IAutoMovieHumanSkeleton } from "@automovie/interface";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanBodyLaw } from "../../../generation/AutoMovieHumanBodyLaw";
import { AutoMovieHumanFootSurface } from "../../../generation/AutoMovieHumanFootSurface";
import { AutoMovieHumanNeckSurface } from "../../../generation/AutoMovieHumanNeckSurface";
import { AutoMovieHumanBindingInputs } from "../../../skeleton/AutoMovieHumanBindingInputs";
import { AutoMovieHumanJointCentres } from "../../../skeleton/AutoMovieHumanJointCentres";
import { AutoMovieHumanNeutral } from "../../../skeleton/AutoMovieHumanNeutral";
import { AutoMovieHumanPreparedKinematics } from "../../../skeleton/AutoMovieHumanPreparedKinematics";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

export function prepare(
  params: IAutoMovieHumanParameters,
  options: IAutoMovieHumanSkeleton.IPrepareOptions = {},
): IAutoMovieHumanPoseEvaluator {
  const height: number = AutoMovieHumanBodyAnatomy.resolve(params).stature;
  if (height <= 0)
    throw new Error("Human stickman requires a positive stature");

  // The skeleton is derived from the same calibration the skin is lofted
  // from, the shape law's output for these parameters.
  const calibration: IAutoMovieHumanBodyCalibration =
    options.calibration ?? AutoMovieHumanBodyLaw.calibrate(params).body;
  const mmScale: number = height / calibration.stature;
  const scale: number = mmScale / 1000;
  const footSurface: IAutoMovieHumanFootSurface.IOutput | undefined =
    options.footSurface
      ? AutoMovieHumanFootSurface.derive(calibration, scale)
      : undefined;
  const neckSurface: IAutoMovieHumanNeckSurface.IOutput | undefined =
    options.neckSurface
      ? AutoMovieHumanNeckSurface.derive(
          calibration,
          scale,
          AutoMovieHumanBodyAnatomy.resolve(params).neckCircumference,
          AutoMovieHumanBodyLaw.headInputs(params).neckLength,
        )
      : undefined;

  const bind: IAutoMovieHumanJointCentres.IJoint[] =
    AutoMovieHumanJointCentres.derive(calibration);
  const neutral: IAutoMovieHumanNeutral.IOutput =
    AutoMovieHumanNeutral.derive(
      AutoMovieHumanBindingInputs.rings(
        calibration,
        AutoMovieHumanNeutral.LEVEL,
      ),
      bind,
    );
  const joints: IAutoMovieHumanJointCentres.IJoint[] = neutral.joints;
  const kinematics: IAutoMovieHumanPreparedKinematics.IPrepared =
    AutoMovieHumanPreparedKinematics.prepare(joints, neutral, scale, mmScale);
  const rest: IAutoMovieHumanBindBone[] = bind.map(
    (joint: IAutoMovieHumanJointCentres.IJoint): IAutoMovieHumanBindBone => ({
      bone: joint.bone,
      parent: joint.parent,
      position: AutoMovieHumanSkeletonMath.times(joint.position, scale),
      tip: joint.tip === null
        ? null
        : AutoMovieHumanSkeletonMath.times(joint.tip, scale),
      radius: joint.radius * scale,
    }),
  );

  const evaluate: IAutoMovieHumanPoseEvaluator = (
    input: NonNullable<IAutoMovieHumanParameters["pose"]> = {},
    clamp: boolean = true,
  ): IAutoMovieHumanSkeleton.IOutput => {
    const output: IAutoMovieHumanPoseProjection = kinematics.evaluate(
      input,
      clamp,
    );
    return {
      bones: rest.map(
        (bone: IAutoMovieHumanBindBone): IAutoMovieHumanBindBone => ({
          ...bone,
          position: [...bone.position],
          tip: bone.tip === null ? null : [...bone.tip],
        }),
      ),
      posed: output.posed,
      clamped: output.clamped,
      ...(neckSurface === undefined
        ? {}
        : { neckSurface: structuredClone(neckSurface) }),
      ...(footSurface === undefined ? {} : { footSurface }),
    };
  };
  evaluate.project = (
    names: readonly string[],
  ): AutoMovieHumanPoseProjectionEvaluator => {
    const selection: IAutoMovieHumanPreparedKinematics.ISelection =
      kinematics.select(names);
    return (
      input: NonNullable<IAutoMovieHumanParameters["pose"]> = {},
      clamp: boolean = true,
    ): IAutoMovieHumanPoseProjection =>
      kinematics.evaluate(input, clamp, selection);
  };
  return evaluate;
}
