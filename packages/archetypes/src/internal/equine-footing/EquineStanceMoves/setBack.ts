import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";
import type * as EquineStanceRows from "../EquineStanceRows";
import * as EquineStanceSupport from "../EquineStanceSupport";

/**
 * A set back against a rope: the horse sits back on its hocks, the
 * hindquarters lowered by `pitch` about the shoulder joints while all four
 * hooves stay planted, holds, and stands up again as it began.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The set back.
 * Returns: Its plan.
 */
export function setBack<Id extends string, D extends string>(
  body: EquineBodyPose.IPrepared<Id, D>,
  start: EquineStanceRows.IState,
  cue: AutoMovieArchetypeEquineStanceCue.ISetBack,
): EquineStanceRows.IPlan {
  const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      body.chains.leftFore[0]!,
      body.chains.rightFore[0]!,
    ),
    0.5,
  );
  const sat: AutoMovieArchetypeFrame.IMotion = AutoMovieArchetypeFrame.chain(
    EquineBodyPose.turn(
      cue.pitch,
      0,
      EquineBodyPose.point(start.trunk, shoulders),
      { x: 0, y: 0, z: 0 },
      EquineStanceSupport.heading(start.trunk),
    ),
    start.trunk,
  );
  const sit: ReturnType<typeof EquineStanceSupport.prepareBlend> =
    EquineStanceSupport.prepareBlend(start.trunk, sat);
  // It stands up as it began: a state of its own, so the exit returns forward over 1 to 2.
  const end: EquineStanceRows.IState = { ...start };
  return {
    cue,
    start,
    end,
    keys: [0.5, 1, 1.5, 2],
    events: [],
    goal: (share: number): EquineBodyPose.IGoal => ({
      trunk: sit(share <= 1 ? share : 2 - share),
      limbs: EquineStanceSupport.placed(start.anchors),
    }),
  };
}
