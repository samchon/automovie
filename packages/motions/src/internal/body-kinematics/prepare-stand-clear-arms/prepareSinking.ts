import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  PlaceHumanDigitColliders,
} from "../../hand-kinematics/PlaceHumanDigitColliders";
import {
  prepareHumanDigitColliders,
} from "../../hand-kinematics/prepareHumanDigitColliders";
import {
  prepareReadHumanDigitDepth,
} from "../../hand-kinematics/prepareReadHumanDigitDepth";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { DIGIT } from "./DIGIT";
import type { ISinks } from "./ISinks";

/**
 * The digit-depth reader of a stance: resolved once, a candidate re-clamping
 * one upper arm's record.
 */
export function prepareSinking(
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
