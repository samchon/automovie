import { AutoMovieCoreGravity } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { foldedEquineStanceSupport } from "../equine-footing/foldedEquineStanceSupport";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";
import { placedEquineStanceSupport } from "../equine-footing/placedEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "../equine-footing/prepareBlendEquineStanceSupport";
import { EQUINE_AIRS_TUCK } from "./EQUINE_AIRS_TUCK";
import { EQUINE_CAPRIOLE_GATHER } from "./EQUINE_CAPRIOLE_GATHER";

/**
 * The capriole from a halt.
 * @param body The prepared solver.
 * @param start The stance it starts from.
 * @param cue The capriole.
 * @returns Its plan, returning to the start.
 */
export function caprioleEquineAirs<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.ICapriole,
): IEquineStanceRowsPlan {
  const gathered: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
    start.trunk,
    { x: 0, y: -EQUINE_CAPRIOLE_GATHER, z: 0 },
  );
  const placed: Record<
    AutoMovieArchetypeQuadrupedBody.Limb,
    EquineBodyPoseLimb
  > = placedEquineStanceSupport(start.anchors);
  const chains: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  > = {
    leftFore: body.chain("leftFore", gathered, placed.leftFore),
    rightFore: body.chain("rightFore", gathered, placed.rightFore),
    leftHind: body.chain("leftHind", gathered, placed.leftHind),
    rightHind: body.chain("rightHind", gathered, placed.rightHind),
  };
  const apex: number = (AutoMovieCoreGravity.STANDARD *
    cue.hold *
    cue.hold) /
    8;
  const gather: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(start.trunk, gathered);
  return {
    cue,
    start,
    end: start,
    keys: [1],
    events: [],
    goal: (share: number): IEquineBodyPoseGoal => ({
      trunk: gather(share),
      limbs: placed,
    }),
    hold: (seconds: number): IEquineBodyPoseGoal => {
      const u: number = Math.max(0, Math.min(1, seconds / cue.hold));
      const tuck: number = Math.sin(Math.PI * u);
      const limbs: Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        EquineBodyPoseLimb
      > = {
        leftFore: foldedEquineStanceSupport(
          chains.leftFore,
          EQUINE_AIRS_TUCK.fore,
          tuck,
        ),
        rightFore: foldedEquineStanceSupport(
          chains.rightFore,
          EQUINE_AIRS_TUCK.fore,
          tuck,
        ),
        leftHind: foldedEquineStanceSupport(
          chains.leftHind,
          EQUINE_AIRS_TUCK.kick,
          tuck * tuck,
        ),
        rightHind: foldedEquineStanceSupport(
          chains.rightHind,
          EQUINE_AIRS_TUCK.kick,
          tuck * tuck,
        ),
      };
      return {
        trunk: movedEquineStanceSupport(gathered, {
          x: 0,
          y: 4 * apex * u * (1 - u),
          z: 0,
        }),
        limbs,
      };
    },
  };
}
