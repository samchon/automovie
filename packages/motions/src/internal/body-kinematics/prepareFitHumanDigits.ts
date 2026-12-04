import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import { HUMAN_DIGIT_COUPLING } from "../hand-kinematics/HUMAN_DIGIT_COUPLING";
import { HUMAN_POSTURE_DIGITS } from "../hand-kinematics/HUMAN_POSTURE_DIGITS";
import type { HumanSideLabel } from "../hand-kinematics/HumanSideLabel";
import { prepareCarryHumanDigitGoal } from "../hand-kinematics/prepareCarryHumanDigitGoal";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareSelectHumanDigitGoals } from "../hand-kinematics/prepareSelectHumanDigitGoals";
import { readHumanDigitBones } from "../hand-kinematics/readHumanDigitBones";

/*
 * A posture's digit goals fitted on a pose whose arms are already placed: each
 * digit with a goal, in `HUMAN_POSTURE_DIGITS` order, brings its tip or pad to
 * its point by the engine's digit inverse kinematics, with the rest of the
 * body held fixed. The engine uses analytic columns for separable clinical
 * joints and feasible differences for coupled projections.
 *
 * The arm's goal never depends on a digit's (it places a hand frame from a
 * task, a grip socket or a palm), so fitting the digits after every limb is not
 * circular: the hand is where the arm put it and each digit reaches from there.
 * A goal on a bone (`on`) is carried into the world from the pose as fitted,
 * including any digit fitted before it, so a fingertip on the other hand's
 * thumb follows that thumb. A pad laid on a surface faces against the surface's
 * normal.
 *
 * A finger's distal joint follows its middle joint at two thirds as the fit's
 * second task, after the point (`HUMAN_DIGIT_COUPLING`); the thumb has none.
 * A goal outside a digit's workspace leaves the digit at the nearest point it
 * reaches; the residual is the audits' to report against the act's own bound.
 * How deep a hand's digits lie in the rest of the body is
 * `readHumanDigitDepth`.
 * Parameter body: The performer's body.
 * Parameter requested: Optional observational bone demand; independent
 * unobserved world digits may be omitted after ordered authored admission,
 * while unsupported/attached goals keep the full request.
 * Returns: The reader, at the pose with its limbs fitted and the posture's
 * digit goals, of the pose with the goals fitted; the same pose when there are
 * none.
 */
export function prepareFitHumanDigits(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  pose: IAutoMoviePose,
  digits: IAutoMovieMotionHumanPosture["digits"],
) => IAutoMoviePose {
  const select: ReturnType<typeof prepareSelectHumanDigitGoals> | undefined =
    requested === undefined
      ? undefined
      : prepareSelectHumanDigitGoals(body, requested);
  const carry: ReturnType<typeof prepareCarryHumanDigitGoal> =
    prepareCarryHumanDigitGoal(body);
  const admit: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    NO_BONES,
  );
  const fits: readonly IDigit[] = HUMAN_POSTURE_DIGITS.map(
    (digit: (typeof HUMAN_POSTURE_DIGITS)[number]): IDigit => {
      const side: AutoMovieHumanSide = digit.startsWith("left")
        ? "left"
        : "right";
      const name: string = digit.slice(side.length);
      const Side: HumanSideLabel = side === "left" ? "Left" : "Right";
      const bones: AutoMovieHumanoidBone[] = readHumanDigitBones(side, name);
      function surface(of: string): ISurface {
        const region: IAutoMovieHumanoidSurfaces.IFrame =
          body.surfaces.regions[
            `${name.toLowerCase()}${of}${Side}` as AutoMovieHumanoidRegion
          ];
        function fit(rate: boolean): Fit {
          return AutoMovieEngineKinematics.prepareFitDigitToTarget({
            skeleton: body.skeleton,
            topology: body.topology,
            rig: body.poseResolution,
            bones,
            effector: {
              bone: region.bone,
              point: region.point,
              normal: region.normal,
            },
            ...(name === "Thumb" ? {} : { coupling: HUMAN_DIGIT_COUPLING }),
            // A goal in free space is eased short near the digit's full reach,
            // where a joint's rate per millimetre has no bound; a goal on a
            // bone is a contact, which is met or it is no contact, so it is
            // not eased.
            ...(rate ? { rate: RATE } : {}),
            jointAxes: AutoMovieEngineHumanoidJointAxes,
            restFrames: AutoMovieEngineHumanoidRestFrame,
          });
        }
        // A digit the rig does not have refuses where a goal asks it.
        const complete: boolean = [...bones, region.bone].every(
          (bone: AutoMovieHumanoidBone): boolean =>
            readHumanBone(body, bone) !== undefined,
        );
        return complete
          ? { eased: fit(true), held: fit(false) }
          : {
              eased: (...asked: Parameters<Fit>): ReturnType<Fit> =>
                fit(true)(...asked),
              held: (...asked: Parameters<Fit>): ReturnType<Fit> =>
                fit(false)(...asked),
            };
      }
      return {
        goal: (digits: Digits): IAutoMovieHumanDigitGoal | undefined =>
          digits[digit],
        tip: surface("Tip"),
        pad: surface("Pad"),
      };
    },
  );
  return (
    pose: IAutoMoviePose,
    given: IAutoMovieMotionHumanPosture["digits"],
  ): IAutoMoviePose => {
    if (given === undefined) return pose;
    const digits: Digits = select === undefined ? given : select(given);
    if (digits !== given) admit(pose);
    let out: IAutoMoviePose = pose;
    for (const digit of fits) {
      const goal: IAutoMovieHumanDigitGoal | undefined = digit.goal(digits);
      if (goal === undefined) continue;
      const { eased, held }: ISurface =
        goal.surface === "tip" ? digit.tip : digit.pad;

      // A goal on a bone is read in that bone's posed frame.
      const world: IFittedWorld =
        goal.on === undefined ? goal : carry(out, goal.on, goal);
      const result: IAutoMovieFitDigitToTarget.IResult = (
        goal.on === undefined && goal.contact !== true ? eased : held
      )(
        out,
        world.point,
        world.normal === undefined
          ? undefined
          : AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.normalize(world.normal),
              -1,
            ),
        // A sliding pad meets the face's plane and facing first.
        world.normal !== undefined && goal.slide === true ? true : undefined,
      );
      const fitted: (IAutoMovieJointPose | undefined)[] = [];
      for (const joint of result.joints)
        fitted[AutoMovieEngineBoneIndex[joint.bone]] = joint;
      out = {
        ...out,
        joints: out.joints.map(
          (j: IAutoMovieJointPose): IAutoMovieJointPose =>
            fitted[AutoMovieEngineBoneIndex[j.bone]] ?? j,
        ),
      };
    }
    return out;
  };
}

type Digits = NonNullable<IAutoMovieMotionHumanPosture["digits"]>;

type Fit = ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitToTarget>;

/*
 * A digit's surface brought to a goal: one in free space, eased, or one held
 * on a bone.
 */
interface ISurface {
  eased: Fit;
  held: Fit;
}

/*
 * A digit: its goal among a posture's, and its two surfaces.
 */
interface IDigit {
  goal: (digits: Digits) => IAutoMovieHumanDigitGoal | undefined;
  tip: ISurface;
  pad: ISurface;
}

/*
 * A digit goal's point and facing in the world.
 */
interface IFittedWorld {
  point: IAutoMovieVector3;
  normal?: IAutoMovieVector3;
}

/*
 * The radial extension rate soft IK is derived for, degrees per metre: 5
 * degrees per millimetre, third acceptance line (`fitDigitToTarget`'s `rate`).
 * The target is eased only near full extension, with the distance traded away
 * left in the residual; a goal on a bone, a contact, is not eased.
 */
const RATE: number = 5000;

/*
 * Ordered clinical admission with no unobserved output frames or numerical
 * digit solve.
 */
const NO_BONES: readonly AutoMovieHumanoidBone[] = [];
