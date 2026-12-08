import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import { ZERO } from "../world-axes/ZERO";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { headingEquineStanceSupport } from "./headingEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";

/**
 * A set back against a rope: the horse sits back on its hocks, the
 * hindquarters lowered by `pitch` about the shoulder joints while all four
 * hooves stay planted, holds, and stands up again as it began.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The set back.
 * @returns Its plan.
 */
export function setBackEquineStanceMoves<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.ISetBack,
): IEquineStanceRowsPlan {
  const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      body.chains.leftFore[0]!,
      body.chains.rightFore[0]!,
    ),
    0.5,
  );
  const pivot: IAutoMovieVector3 = pointEquineBodyPose(start.trunk, shoulders);
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(start.trunk);
  // The hindquarters sink about the shoulders through a share of the pitch.
  function sit(share: number): AutoMovieArchetypeFrame.IMotion {
    return AutoMovieArchetypeFrame.chain(
      turnEquineBodyPose(cue.pitch * share, 0, pivot, ZERO, heading),
      start.trunk,
    );
  }
  // It stands up as it began: a state of its own, so the exit returns forward over 1 to 2.
  const end: IEquineStanceRowsState = { ...start };
  return {
    cue,
    start,
    end,
    keys: [0.5, 1, 1.5, 2],
    events: [],
    goal: (share: number): IEquineBodyPoseGoal => ({
      trunk: sit(share <= 1 ? share : 2 - share),
      limbs: placedEquineStanceSupport(start.anchors),
    }),
  };
}
