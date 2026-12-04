import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import type * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";
import type { IPlan, IState } from "../../equine-footing/EquineStanceRows";
import * as EquineStanceSupport from "../../equine-footing/EquineStanceSupport";

import { GRAVITY } from "./GRAVITY";
import { TUCK } from "./TUCK";

/**
 * The capriole from a halt.
 * Parameter body: The prepared solver.
 * Parameter start: The stance it starts from.
 * Parameter cue: The capriole.
 * Returns: Its plan, returning to the start.
 */
export function capriole<Id extends string, D extends string>(
  body: EquineBodyPose.IPrepared<Id, D>,
  start: IState,
  cue: AutoMovieArchetypeEquineStanceCue.ICapriole,
): IPlan {
  const gathered: AutoMovieArchetypeFrame.IMotion = EquineStanceSupport.moved(
    start.trunk,
    { x: 0, y: -GATHER, z: 0 },
  );
  const placed: Record<
    AutoMovieArchetypeQuadrupedBody.Limb,
    EquineBodyPose.Limb
  > = EquineStanceSupport.placed(start.anchors);
  const chains: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  > = {
    leftFore: body.chain("leftFore", gathered, placed.leftFore),
    rightFore: body.chain("rightFore", gathered, placed.rightFore),
    leftHind: body.chain("leftHind", gathered, placed.leftHind),
    rightHind: body.chain("rightHind", gathered, placed.rightHind),
  };
  const apex: number = (GRAVITY * cue.hold * cue.hold) / 8;
  const gather: ReturnType<typeof EquineStanceSupport.prepareBlend> =
    EquineStanceSupport.prepareBlend(start.trunk, gathered);
  return {
    cue,
    start,
    end: start,
    keys: [1],
    events: [],
    goal: (share: number): EquineBodyPose.IGoal => ({
      trunk: gather(share),
      limbs: placed,
    }),
    hold: (seconds: number): EquineBodyPose.IGoal => {
      const u: number = Math.max(0, Math.min(1, seconds / cue.hold));
      const tuck: number = Math.sin(Math.PI * u);
      const limbs: Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        EquineBodyPose.Limb
      > = {
        leftFore: EquineStanceSupport.folded(
          chains.leftFore,
          TUCK.fore,
          tuck,
        ),
        rightFore: EquineStanceSupport.folded(
          chains.rightFore,
          TUCK.fore,
          tuck,
        ),
        leftHind: EquineStanceSupport.folded(
          chains.leftHind,
          TUCK.kick,
          tuck * tuck,
        ),
        rightHind: EquineStanceSupport.folded(
          chains.rightHind,
          TUCK.kick,
          tuck * tuck,
        ),
      };
      return {
        trunk: EquineStanceSupport.moved(gathered, {
          x: 0,
          y: 4 * apex * u * (1 - u),
          z: 0,
        }),
        limbs,
      };
    },
  };
}

/*
 * The capriole's gathering drop before take-off, metres: authored.
 */
const GATHER: number = 0.06;
