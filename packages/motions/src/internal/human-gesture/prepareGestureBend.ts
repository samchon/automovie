import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
import { HUMAN_BONES_CHEST } from "../../posture/internal/HUMAN_BONES_CHEST";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IGestureStrokeBend } from "./IGestureStrokeBend";

/*
 * The bend of a posture's spine from a reference trunk, in the posture's
 * heading frame about its root. Read once on the gesture's entry.
 * Parameter body: The body.
 * Parameter reference: Trunk joints defining the gesture's neutral placement.
 * Each omitted joint is straight.
 * Returns: For the posture, the bend, or none for a straight trunk.
 */
export function prepareGestureBend(
  body: IAutoMovieMotionHumanBody,
  reference: IAutoMovieMotionHumanPosture["joints"] = STRAIGHT,
): (posture: IAutoMovieMotionHumanPosture) => IGestureStrokeBend | undefined {
  const hips: IAutoMovieMotionHumanPosture["joints"]["hips"] =
    reference.hips ?? STRAIGHT.hips;
  const spine: IAutoMovieMotionHumanPosture["joints"]["spine"] =
    reference.spine ?? STRAIGHT.spine;
  const chest: IAutoMovieMotionHumanPosture["joints"]["chest"] =
    reference.chest ?? STRAIGHT.chest;
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HUMAN_BONES_CHEST);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IGestureStrokeBend | undefined => {
    const posed: IAutoMovieResolvedBone =
      trunk(posture)[AutoMovieEngineBoneIndex.chest]!;
    const straight: IAutoMovieResolvedBone = trunk(posture, {
      ...posture.joints,
      hips,
      spine,
      chest,
    })[AutoMovieEngineBoneIndex.chest]!;
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      posed.worldRotation,
      AutoMovieEngineQuaternion.inverse(straight.worldRotation),
    );
    if (
      AutoMovieEngineQuaternion.angle(
        turn,
        AutoMovieEngineQuaternion.identity(),
      ) < 1e-9 &&
      AutoMovieEngineVector3.distance(
        posed.worldPosition,
        straight.worldPosition,
      ) < 1e-9
    )
      return undefined;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      humanPostureHeading(posture),
    );
    const heading: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(inverse);
    return {
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(inverse, turn),
        heading,
      ),
      from: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(straight.worldPosition, posture.root),
      ),
      to: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(posed.worldPosition, posture.root),
      ),
    };
  };
}

/*
 * The trunk's joints of a body standing straight.
 */
const STRAIGHT = {
  hips: [0, 0, 0],
  spine: [0, 0, 0],
  chest: [0, 0, 0],
} as const satisfies IAutoMovieMotionHumanPosture["joints"];
