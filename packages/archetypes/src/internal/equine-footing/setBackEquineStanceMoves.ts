import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { headingEquineStanceSupport } from "./headingEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";

/**
 * A set back against a rope: the horse sits back on its hocks, the
 * hindquarters lowered by `pitch` about the shoulder joints while all four
 * hooves stay planted, holds, and stands up again as it began.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The set back.
 * Returns: Its plan.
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
  const sat: AutoMovieArchetypeFrame.IMotion = AutoMovieArchetypeFrame.chain(
    turnEquineBodyPose(
      cue.pitch,
      0,
      pointEquineBodyPose(start.trunk, shoulders),
      { x: 0, y: 0, z: 0 },
      headingEquineStanceSupport(start.trunk),
    ),
    start.trunk,
  );
  const sit: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(start.trunk, sat);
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
