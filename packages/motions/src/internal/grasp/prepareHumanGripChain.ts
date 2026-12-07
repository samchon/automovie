import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { prepareHumanGripBones } from "../pickup/prepareHumanGripBones";

/**
 * A digit's curl chain from its declared capsules: each phalanx's own radius
 * and the distal capsule's far core end in the distal bone's frame.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The reader of a digit's chain.
 * When the profile declares no capsule on a phalanx of the
 * digit.
 */
export function prepareHumanGripChain(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  digit: IAutoMovieMotionHumanGrip.Digit,
) => IAutoMovieCurlChainUntilContact.IChain {
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  function capsule(
    bone: AutoMovieHumanoidBone,
  ): Extract<IAutoMoviePhysicalShape, IChainCapsule> {
    const shape: IAutoMoviePhysicalShape | undefined = body.profile.segments
      .find((s: IAutoMoviePhysicalSegment): boolean => s.bone === bone)
      ?.shapes.find(
        (s: IAutoMoviePhysicalShape): boolean => s.kind === "capsule",
      );
    if (shape === undefined || shape.kind !== "capsule")
      throw new Error(
        `The body's profile declares no capsule on ${bone}; a grasp needs its digits' colliders`,
      );
    return shape;
  }
  return (
    digit: IAutoMovieMotionHumanGrip.Digit,
  ): IAutoMovieCurlChainUntilContact.IChain => {
    const list: AutoMovieHumanoidBone[] = bonesOf(digit);
    const distal: Extract<IAutoMoviePhysicalShape, IChainDistal> = capsule(
      list[2]!,
    );
    return {
      bones: list,
      tip: AutoMovieEngineVector3.add(
        distal.transform.position,
        AutoMovieEngineQuaternion.rotateVector(distal.transform.rotation, {
          x: 0,
          y: distal.halfLength,
          z: 0,
        }),
      ),
      radii: [
        capsule(list[0]!).radius,
        capsule(list[1]!).radius,
        distal.radius,
      ],
    };
  };
}

/**
 * The record of `IChainDistal`'s site.
 */
type IChainDistal = { kind: "capsule" };

/**
 * The record of `IChainCapsule`'s site.
 */
type IChainCapsule = { kind: "capsule" };
