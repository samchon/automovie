import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GRIP_CLOSING } from "../../internal/grasp/HUMAN_GRIP_CLOSING";
import { prepareHumanGripBones } from "../../internal/pickup/prepareHumanGripBones";
import { prepareHumanGripChain } from "../../internal/grasp/prepareHumanGripChain";
import { listResolvedBones } from "../../internal/prop-interception/listResolvedBones";
import { prepareHumanCollidersReading } from "../../internal/collider-distance/prepareHumanCollidersReading";

/*
 * The geometry of the clasp's clearance test (`HumanClasp.prepareChoose`): each
 * candidate hand's phalanx capsules and the partner candidate's forearm
 * collider, placed once per candidate, and the least signed gap between them,
 * queried per pair.
 */
export namespace HumanClaspClearance {
  /*
   * One phalanx capsule of a candidate's displayed hand.
   */
  export interface IPhalanx {
    /*
     * Proximal world point, metres.
     */
    from: IAutoMovieVector3;

    /*
     * Distal world point, metres.
     */
    to: IAutoMovieVector3;

    /*
     * Capsule radius, metres.
     */
    radius: number;
  }

  /*
   * Prepare a body's digit capsules for its candidate poses.
   * Parameter body: The body, unchanged through the search.
   * Parameter side: The hand.
   * Returns: A reader of a candidate's displayed bones that places its fifteen
   * phalanx segments, world metres, in power-grip closing order.
   */
  export function prepareDigits(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (bones: IAutoMovieResolvedBones) => readonly IPhalanx[] {
    const chainOf: ReturnType<typeof prepareHumanGripChain> =
      prepareHumanGripChain(body, side);
    return preparePlacedDigits(
      HUMAN_GRIP_CLOSING.power.map(
        (
          digit: IAutoMovieMotionHumanGrip.Digit,
        ): IAutoMovieCurlChainUntilContact.IChain => chainOf(digit),
      ),
    );
  }

  /*
   * The bones the clasp's digit, forearm and closure geometry reads: one side's
   * lower arm, hand and power-grip digit bones.
   * Parameter side: The hand.
   * Returns: A fresh name set.
   */
  export function bones(
    side: AutoMovieHumanSide,
  ): readonly AutoMovieHumanoidBone[] {
    // No bone twice: `humanGripBones` names a digit's three bones by that
    // digit's own name, and no digit is the forearm or the hand.
    const bonesOf: ReturnType<typeof prepareHumanGripBones> =
      prepareHumanGripBones(side);
    return [
      `${side}LowerArm`,
      `${side}Hand`,
      ...HUMAN_GRIP_CLOSING.power.flatMap(
        (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
          bonesOf(digit),
      ),
    ];
  }

  /*
   * A candidate's forearm collider, placed for the pair search.
   * Parameter body: The forearm's owner.
   * Parameter side: The forearm.
   * Returns: From that person's displayed bones, world frame, the placed
   * collider's distance reader.
   */
  export function prepareForearm(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    bones: IAutoMovieResolvedBones,
  ) => ReturnType<ReturnType<typeof prepareHumanCollidersReading>> {
    const index: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
    const reading: ReturnType<typeof prepareHumanCollidersReading> =
      prepareHumanCollidersReading(body);
    return (
      bones: IAutoMovieResolvedBones,
    ): ReturnType<ReturnType<typeof prepareHumanCollidersReading>> =>
      reading(listResolvedBones([bones[index]!]));
  }

  /*
   * The least signed gap from a hand's phalanges to a forearm collider.
   * Parameter phalanges: The hand's placed phalanx segments.
   * Parameter geometry: The forearm's distance reader.
   * Returns: Metres, negative inside.
   */
  export function between(
    phalanges: readonly IPhalanx[],
    geometry: ReturnType<ReturnType<typeof prepareHumanCollidersReading>>,
  ): number {
    let least: number = Infinity;
    for (const phalanx of phalanges)
      least = Math.min(
        least,
        geometry.segment(phalanx.from, phalanx.to).distance - phalanx.radius,
      );
    return least;
  }
}

/*
 * Place every phalanx capsule of the power-grip digits from a candidate's
 * frames, in closing order.
 */
function preparePlacedDigits(
  chains: readonly IAutoMovieCurlChainUntilContact.IChain[],
): (bones: IAutoMovieResolvedBones) => readonly HumanClaspClearance.IPhalanx[] {
  // Each phalanx's bone, the bone it points at (none for a digit's last,
  // which points along its tip), the tip and the radius.
  const segments: ISegment[] = chains.flatMap(
    (chain: IAutoMovieCurlChainUntilContact.IChain): ISegment[] =>
      chain.bones.map(
        (bone: AutoMovieHumanoidBone, index: number): ISegment => {
          const next: AutoMovieHumanoidBone | undefined =
            chain.bones[index + 1];
          return {
            from: AutoMovieEngineBoneIndex[bone],
            next: next === undefined ? undefined : AutoMovieEngineBoneIndex[next],
            tip: chain.tip,
            radius: chain.radii[index]!,
          };
        },
      ),
  );
  return (
    bones: IAutoMovieResolvedBones,
  ): readonly HumanClaspClearance.IPhalanx[] =>
    segments.map((segment: ISegment): HumanClaspClearance.IPhalanx => {
      const from: IAutoMovieResolvedBone = bones[segment.from]!;
      return {
        from: from.worldPosition,
        to:
          segment.next === undefined
            ? AutoMovieEngineVector3.add(
                from.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  from.worldRotation,
                  segment.tip,
                ),
              )
            : bones[segment.next]!.worldPosition,
        radius: segment.radius,
      };
    });
}

/*
 * A phalanx's bones by index, tip and radius.
 */
interface ISegment {
  from: number;
  next: number | undefined;
  tip: IAutoMovieVector3;
  radius: number;
}
