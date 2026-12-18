import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedJointAngles,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBendSide } from "../bend-strain/prepareHumanBendSide";
import { HUMAN_BEND_ARM_SHARES } from "../bend/HUMAN_BEND_ARM_SHARES";
import { STAND_ELBOW } from "../jump/STAND_ELBOW";
import type { IHumanBendChain } from "./IHumanBendChain";
import { prepareHumanBendChain } from "./prepareHumanBendChain";
import { prepareHumanBendSweep } from "./prepareHumanBendSweep";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";

/**
 * Read the hanging arm's shoulder angles in clinical degrees, on an upright
 * trunk at the origin: the angles an elbow's strain is measured from.
 *
 * Return null when the arm chain or its relaxed elbow candidate is unavailable.
 */
export function readHumanBendHanging(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieResolvedJointAngles | null {
  const chain: IHumanBendChain | null = prepareHumanBendChain(
    body,
    side,
  )(
    prepareHumanBendTrunk(body)({
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
    }),
  );
  if (chain === null) return null;
  // The wrist under the elbow a standing posture relaxes the arm to: the law of
  // cosines on the two segments, as a share of the straight arm.
  const upper: number = body.measure.upperArm;
  const fore: number = body.measure.forearm;
  const flexion: number = (STAND_ELBOW * Math.PI) / 180;
  const share: number =
    Math.sqrt(
      upper * upper + fore * fore + 2 * upper * fore * Math.cos(flexion),
    ) /
    (upper + fore);
  const point: IAutoMovieVector3 = {
    x: chain.shoulder.x,
    y: chain.shoulder.y - share * chain.span,
    z: chain.shoulder.z,
  };
  const { out, up, forward }: IAutoMovieMotionHumanBend.IShares =
    HUMAN_BEND_ARM_SHARES.hang;
  const rest: IAutoMovieVector3 = body.rest[
    side === "left"
      ? AutoMovieCoreBoneIndex.leftUpperArm
      : AutoMovieCoreBoneIndex.rightUpperArm
  ]!;
  return (
    prepareHumanBendSweep(
      chain,
      body,
      side,
      null,
    )(
      point,
      undefined,
      prepareHumanBendSide(chain.shoulder, point, {
        x: rest.x + (side === "left" ? out : -out) * upper,
        y: rest.y + up * upper,
        z: rest.z + forward * upper,
      }),
    )?.candidate.angles ?? null
  );
}
