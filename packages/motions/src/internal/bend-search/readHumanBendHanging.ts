import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedJointAngles,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanBendChain } from "./IHumanBendChain";
import { prepareHumanBendChain } from "./prepareHumanBendChain";
import { prepareHumanBendSide } from "../bend-strain/prepareHumanBendSide";
import { prepareHumanBendSweep } from "./prepareHumanBendSweep";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";
import { STAND_ELBOW } from "../../compose/locomotion/STAND_ELBOW";
import type { IHumanBendArmPreset } from "./IHumanBendArmPreset";

/**
 * Read the hanging arm's shoulder angles in clinical degrees.
 *
 * Return null when the arm chain or its relaxed elbow candidate is unavailable.
 */
export function readHumanBendHanging(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  preparePreset: IHumanBendArmPreset,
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
  // The wrist under the elbow a standing posture relaxes the arm to
  // (`StandData.ELBOW`): the law of cosines on the two segments, as a share
  // of the straight arm.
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
  return (
    prepareHumanBendSweep(
      chain,
      body,
      side,
      null,
    )(
      point,
      undefined,
      prepareHumanBendSide(
        chain.shoulder,
        point,
        preparePreset(body, side, "hang")({
          root: { x: 0, y: 0, z: 0 },
          yaw: 0,
        }),
      ),
    )?.candidate.angles ?? null
  );
}
