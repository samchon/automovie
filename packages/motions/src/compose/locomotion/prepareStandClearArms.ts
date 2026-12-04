import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import type {
  PlaceHumanDigitColliders,
} from "../../posture/internal/PlaceHumanDigitColliders";
import {
  prepareHumanDigitColliders,
} from "../../posture/internal/prepareHumanDigitColliders";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareReadHumanDigitDepth } from "../../posture/internal/prepareReadHumanDigitDepth";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * The relaxed hanging arms of a body over the stance it actually stands in: the
 * quiet stance's relaxed arms (`standRelaxed`), each shoulder abducted further
 * by the least angle that leaves that hand's digits clear of the body in this
 * stance. The relaxed arm's rule is the least abduction that hangs the hand
 * beside the thigh with its digits clear; a stance whose thighs lie elsewhere
 * than the quiet stance's (a fighting stance's staggered feet, a wide stance)
 * moves the thigh under the hand, so the rule is read again on the thighs as
 * they stand. An arm already clear keeps the quiet abduction, so a stance near
 * the quiet one hangs its arms as every other stand does.
 * Parameter body: The body.
 * Returns: The two arms' and hands' clinical angles over the standing postures
 * the arms hang in, clear of every one (a stand's entry and settled stances,
 * the ends of its settle); their own arm and digit angles are replaced.
 * When the shoulder has no abduction range.
 */
export function prepareStandClearArms(
  body: IAutoMovieMotionHumanBody,
): (
  stances: readonly IAutoMovieMotionHumanPosture[],
) => Partial<
  Record<AutoMovieHumanoidBone, readonly [number, number, number]>
> {
  const quiet: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = body.relaxed;
  const sinking: ReturnType<typeof prepareSinking> = prepareSinking(body);
  const leftRange: IAutoMovieAngleRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      "leftUpperArm",
      readHumanBone(body, "leftUpperArm")?.constraint ?? null,
    )?.abduction;
  const rightRange: IAutoMovieAngleRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      "rightUpperArm",
      readHumanBone(body, "rightUpperArm")?.constraint ?? null,
    )?.abduction;

  // The least abduction, from the quiet one on, that hangs an arm clear of
  // every stance; none when the quiet one does.
  function clear(
    start: number,
    range: IAutoMovieAngleRange | null | undefined,
    sinks: (abduction: number) => boolean,
  ): number | undefined {
    if (!sinks(start)) return undefined;
    if (range === null || range === undefined)
      throw new Error("The shoulder has no abduction range to hang the arm in");
    let lo: number = start;
    let hi: number = range.max;
    while (hi - lo > AutoMovieEngineRomTolerance) {
      const mid: number = (lo + hi) / 2;
      if (sinks(mid)) lo = mid;
      else hi = mid;
    }
    return hi;
  }
  return (stances) => {
    const readers: readonly ISinks[] = stances.map(sinking);
    const left: number | undefined = clear(
      quiet.leftUpperArm![1],
      leftRange,
      (abduction: number): boolean =>
        readers.some((read: ISinks): boolean => read.left(abduction)),
    );
    const right: number | undefined = clear(
      quiet.rightUpperArm![1],
      rightRange,
      (abduction: number): boolean =>
        readers.some((read: ISinks): boolean => read.right(abduction)),
    );
    return {
      ...quiet,
      ...(left === undefined ? {} : { leftUpperArm: [0, left, 0] as const }),
      ...(right === undefined ? {} : { rightUpperArm: [0, right, 0] as const }),
    };
  };
}

/*
 * Whether a side's hand, hung at an abduction, sinks its digits into the body
 * in one stance.
 */
interface ISinks {
  left: (abduction: number) => boolean;
  right: (abduction: number) => boolean;
}

/*
 * The digit-depth reader of a stance: resolved once, a candidate re-clamping
 * one upper arm's record.
 */
function prepareSinking(
  body: IAutoMovieMotionHumanBody,
): (stance: IAutoMovieMotionHumanPosture) => ISinks {
  const quiet: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = body.relaxed;
  const clampJoint: IAutoMovieClampPose.IJoints = body.projection.joints;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const placement: PlaceHumanDigitColliders = prepareHumanDigitColliders(body)();
  const depthLeft: ReturnType<typeof prepareReadHumanDigitDepth> =
    prepareReadHumanDigitDepth(body, "left");
  const depthRight: ReturnType<typeof prepareReadHumanDigitDepth> =
    prepareReadHumanDigitDepth(body, "right");
  const digits: boolean[] = [];
  for (const { bone } of body.skeleton.bones)
    digits[AutoMovieEngineBoneIndex[bone]] = DIGIT.test(bone);
  return (stance) => {
    const hung: IAutoMovieMotionHumanPosture = {
      ...stance,
      joints: { ...stance.joints, ...quiet },
    };
    const resolved: IAutoMoviePose = resolve(hung).pose;

    // The stated relaxed shape, before any clearing of the resolver's.
    const shaped: IAutoMoviePose = {
      ...resolved,
      joints: resolved.joints.map(
        (j: IAutoMovieJointPose): IAutoMovieJointPose => {
          const a: readonly [number, number, number] | undefined =
            quiet[j.bone];
          return a === undefined || !digits[AutoMovieEngineBoneIndex[j.bone]]
            ? j
            : { bone: j.bone, flexion: a[0], abduction: a[1], twist: a[2] };
        },
      ),
    };

    const shapedDigits: (IAutoMovieJointPose | undefined)[] = [];
    let left: number = -1;
    let right: number = -1;
    for (let i: number = 0; i < shaped.joints.length; ++i) {
      const joint: IAutoMovieJointPose = shaped.joints[i]!;
      if (joint.bone === "leftUpperArm" && left === -1) left = i;
      else if (joint.bone === "rightUpperArm" && right === -1) right = i;
      const place: number = AutoMovieEngineBoneIndex[joint.bone];
      if (digits[place]) shapedDigits[place] ??= joint;
    }

    // A candidate differs from the resolved stance in one upper arm's direct
    // record; without the projector's one-joint owner the whole stance
    // resolves again.
    function preparePosed(
      side: AutoMovieHumanSide,
    ): (abduction: number) => IAutoMoviePose {
      const bone: "leftUpperArm" | "rightUpperArm" =
        side === "left" ? "leftUpperArm" : "rightUpperArm";
      const arm: number = side === "left" ? left : right;
      if (clampJoint !== undefined)
        return (abduction: number): IAutoMoviePose => ({
          ...shaped,
          joints: shaped.joints.map(
            (j: IAutoMovieJointPose, place: number): IAutoMovieJointPose =>
              place === arm
                ? clampJoint({ bone, flexion: 0, abduction, twist: 0 })
                : j,
          ),
        });
      const withArm: (
        angles: readonly [number, number, number],
      ) => IAutoMovieMotionHumanPosture["joints"] =
        side === "left"
          ? (angles) => ({ ...hung.joints, leftUpperArm: angles })
          : (angles) => ({ ...hung.joints, rightUpperArm: angles });
      return (abduction: number): IAutoMoviePose => {
        const angles: readonly [number, number, number] = [0, abduction, 0];
        const again: IAutoMoviePose = resolve({
          ...hung,
          joints: withArm(angles),
        }).pose;
        return {
          ...again,
          joints: again.joints.map(
            (j: IAutoMovieJointPose): IAutoMovieJointPose =>
              shapedDigits[AutoMovieEngineBoneIndex[j.bone]] ?? j,
          ),
        };
      };
    }
    function prepareSinks(
      side: AutoMovieHumanSide,
    ): (abduction: number) => boolean {
      const posed: (abduction: number) => IAutoMoviePose = preparePosed(side);
      const depth: ReturnType<typeof prepareReadHumanDigitDepth> =
        side === "left" ? depthLeft : depthRight;
      return (abduction: number): boolean => {
        const bones: IAutoMovieResolvedBones = bonesOf(posed(abduction));
        // A positive witness answers the query. As in Godot's bounded
        // GodotPhysicsDirectSpaceState3D::intersect_shape (MIT), later contacts
        // cannot change that answer.
        return depth(bones, placement(bones), 0) > 0;
      };
    }
    return { left: prepareSinks("left"), right: prepareSinks("right") };
  };
}

/*
 * A digit's bone.
 */
const DIGIT: RegExp = /(Thumb|Index|Middle|Ring|Little)/;
