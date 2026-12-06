import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import { headingEquineStanceSupport } from "../equine-footing/headingEquineStanceSupport";
import { placedEquineStanceSupport } from "../equine-footing/placedEquineStanceSupport";
import { ZERO } from "../world-axes/ZERO";
import { EQUINE_COMFORT_SHAKE } from "./EQUINE_COMFORT_SHAKE";

/**
 * A trunk shake: whole roll cycles over four planted hooves through the hold.
 */
export function shakeEquineComfortRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.IShake,
): IEquineStanceRowsPlan {
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(
    start.trunk,
  );
  const pivot: IAutoMovieVector3 = pointEquineBodyPose(
    start.trunk,
    AutoMovieEngineVector3.scale(
      AutoMovieArchetypeQuadrupedBody.LIMBS.reduce(
        (
          sum: IAutoMovieVector3,
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ) => AutoMovieEngineVector3.add(sum, body.chains[limb][0]!),
        ZERO,
      ),
      1 / AutoMovieArchetypeQuadrupedBody.LIMBS.length,
    ),
  );
  const cycles: number = Math.max(
    1,
    Math.round(cue.hold * EQUINE_COMFORT_SHAKE.hertz),
  );
  const still: IEquineBodyPoseGoal = {
    trunk: start.trunk,
    limbs: placedEquineStanceSupport(start.anchors),
  };
  return {
    cue,
    start,
    end: start,
    keys: [1],
    events: [],
    goal: (): IEquineBodyPoseGoal => still,
    fixedGoal: true,
    hold: (t: number): IEquineBodyPoseGoal => ({
      trunk: AutoMovieArchetypeFrame.chain(
        turnEquineBodyPose(
          0,
          EQUINE_COMFORT_SHAKE.roll *
            Math.sin((2 * Math.PI * cycles * t) / cue.hold),
          pivot,
          ZERO,
          heading,
        ),
        start.trunk,
      ),
      limbs: still.limbs,
    }),
  };
}
