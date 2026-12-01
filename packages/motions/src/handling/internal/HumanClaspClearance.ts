import { listResolvedBones } from "../../posture/internal/listResolvedBones";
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

import { HUMAN_GRIP_CLOSING } from "../../compose/internal/HUMAN_GRIP_CLOSING";
import { humanGripBones } from "../../compose/internal/humanGripBones";
import { humanGripChain } from "../../compose/internal/humanGripChain";
import { humanCollidersReading } from "../../posture/internal/HumanColliders";

/*
 * The geometry of the clasp's clearance test (`HumanClasp.choose`): each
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
    const chains: Map<
      IAutoMovieMotionHumanGrip.Digit,
      IAutoMovieCurlChainUntilContact.IChain
    > = new Map();
    function chain(
      digit: IAutoMovieMotionHumanGrip.Digit,
    ): IAutoMovieCurlChainUntilContact.IChain {
      let current: IAutoMovieCurlChainUntilContact.IChain | undefined =
        chains.get(digit);
      if (current === undefined) {
        current = humanGripChain(body, side, digit);
        chains.set(digit, current);
      }
      return current;
    }
    return (bones: IAutoMovieResolvedBones): readonly IPhalanx[] =>
      placedDigits(bones, chain);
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
    return [
      `${side}LowerArm`,
      `${side}Hand`,
      ...HumanGrip.CLOSING.power.flatMap(
        (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
          humanGripBones(side, digit),
      ),
    ].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
  }

  /*
   * A candidate's forearm collider, placed for the pair search.
   * Parameter body: The forearm's owner.
   * Parameter bones: That person's displayed bones, world frame.
   * Parameter side: The forearm.
   * Returns: The placed collider's distance reader.
   */
  export function forearm(
    body: IAutoMovieMotionHumanBody,
    bones: IAutoMovieResolvedBones,
    side: AutoMovieHumanSide,
  ): ReturnType<typeof humanCollidersReading> {
    const bone: AutoMovieHumanoidBone = `${side}LowerArm`;
    return humanCollidersReading(
      body,
      listResolvedBones([bones[AutoMovieEngineBoneIndex[bone]]!]),
    );
  }

  /*
   * The least signed gap from a hand's phalanges to a forearm collider.
   * Parameter phalanges: The hand's placed phalanx segments.
   * Parameter geometry: The forearm's distance reader.
   * Returns: Metres, negative inside.
   */
  export function between(
    phalanges: readonly IPhalanx[],
    geometry: ReturnType<typeof humanCollidersReading>,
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
function placedDigits(
  bones: IAutoMovieResolvedBones,
  chainAt: (
    digit: IAutoMovieMotionHumanGrip.Digit,
  ) => IAutoMovieCurlChainUntilContact.IChain,
): readonly HumanClaspClearance.IPhalanx[] {
  const out: HumanClaspClearance.IPhalanx[] = [];
  for (const digit of HUMAN_GRIP_CLOSING.power) {
    const chain: IAutoMovieCurlChainUntilContact.IChain = chainAt(digit);
    const count: number = chain.bones.length;
    for (let index: number = 0; index < count; ++index) {
      const bone: AutoMovieHumanoidBone = chain.bones[index]!;
      const from: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex[bone]]!;
      const next: AutoMovieHumanoidBone | undefined = chain.bones[index + 1];
      out.push({
        from: from.worldPosition,
        to:
          next === undefined
            ? AutoMovieEngineVector3.add(
                from.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  from.worldRotation,
                  chain.tip,
                ),
              )
            : bones[AutoMovieEngineBoneIndex[next]]!.worldPosition,
        radius: chain.radii[index]!,
      });
    }
  }
  return out;
}
