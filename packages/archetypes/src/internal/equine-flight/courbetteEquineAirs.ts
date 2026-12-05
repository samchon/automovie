import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { alongEquineStanceSupport } from "../equine-footing/alongEquineStanceSupport";
import { foldedEquineStanceSupport } from "../equine-footing/foldedEquineStanceSupport";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";

import { EQUINE_AIRS_GRAVITY } from "./EQUINE_AIRS_GRAVITY";
import { EQUINE_AIRS_TUCK } from "./EQUINE_AIRS_TUCK";

/**
 * The courbette, from the levade it starts and ends with.
 * Parameter body: The prepared solver.
 * Parameter cue: The courbette.
 * Parameter levade: The levade planned from the same start over the courbette's
 * phases.
 * Returns: The courbette's plan, ending displaced forward by its leaps.
 * For a leap count that is not a positive whole number.
 */
export function courbetteEquineAirs<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  cue: AutoMovieArchetypeEquineStanceCue.ICourbette,
  levade: IEquineStanceRowsPlan,
): IEquineStanceRowsPlan {
  if (cue.leaps <= 0)
    throw new RangeError(
      "A courbette takes a positive whole number of leaps",
    );
  const forward: IAutoMovieVector3 = alongEquineStanceSupport(
    levade.start.trunk,
    { x: 0, y: 0, z: LEAP },
  );
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    forward,
    cue.leaps,
  );
  const held: IEquineBodyPoseGoal = levade.goal(1);
  const period: number = cue.hold / cue.leaps;
  const apex: number = (EQUINE_AIRS_GRAVITY * period * period) / 8;
  const hind: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
    "leftHind",
    "rightHind",
  ];
  return {
    cue,
    start: levade.start,
    end: shiftState(levade.start, travel),
    keys: levade.keys,
    events: levade.events,
    goal: (share: number): IEquineBodyPoseGoal =>
      share <= 1 ? levade.goal(share) : shift(levade.goal(2 - share), travel),
    hold: (seconds: number): IEquineBodyPoseGoal => {
      const k: number = Math.min(cue.leaps - 1, Math.floor(seconds / period));
      const u: number = Math.min(1, seconds / period - k);
      const base: IEquineBodyPoseGoal = shift(
        held,
        AutoMovieEngineVector3.scale(forward, k),
      );
      const limbs: Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        EquineBodyPoseLimb
      > = {
        ...base.limbs,
      };
      for (const limb of hind)
        limbs[limb] = foldedEquineStanceSupport(
          body.chain(limb, base.trunk, base.limbs[limb]),
          EQUINE_AIRS_TUCK.hind,
          Math.sin(Math.PI * u),
        );
      return {
        trunk: movedEquineStanceSupport(
          base.trunk,
          AutoMovieEngineVector3.addScaled(
            { x: 0, y: 4 * apex * u * (1 - u), z: 0 },
            forward,
            u,
          ),
        ),
        limbs,
      };
    },
  };
}

/**
 * A pose moved by a level translation: the trunk shifted and each placed
 * anchor with it.
 */
function shift(
  goal: IEquineBodyPoseGoal,
  by: IAutoMovieVector3,
): IEquineBodyPoseGoal {
  const limbs: Record<
    AutoMovieArchetypeQuadrupedBody.Limb,
    EquineBodyPoseLimb
  > = {
    ...goal.limbs,
  };
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const state: EquineBodyPoseLimb = goal.limbs[limb];
    if (state.kind === "placed")
      limbs[limb] = {
        ...state,
        anchor: AutoMovieEngineVector3.add(state.anchor, by),
      };
  }
  return { trunk: movedEquineStanceSupport(goal.trunk, by), limbs };
}

/**
 * A stance moved by a level translation.
 */
function shiftState(
  state: IEquineStanceRowsState,
  by: IAutoMovieVector3,
): IEquineStanceRowsState {
  return {
    trunk: movedEquineStanceSupport(state.trunk, by),
    anchors: {
      leftFore: AutoMovieEngineVector3.add(state.anchors.leftFore, by),
      rightFore: AutoMovieEngineVector3.add(state.anchors.rightFore, by),
      leftHind: AutoMovieEngineVector3.add(state.anchors.leftHind, by),
      rightHind: AutoMovieEngineVector3.add(state.anchors.rightHind, by),
    },
  };
}

/**
 * Each courbette leap's forward travel, metres: authored.
 */
const LEAP: number = 0.35;
