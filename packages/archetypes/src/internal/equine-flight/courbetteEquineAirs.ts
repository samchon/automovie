import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import { alongEquineStanceSupport } from "../equine-footing/alongEquineStanceSupport";
import { foldedEquineStanceSupport } from "../equine-footing/foldedEquineStanceSupport";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";
import { EQUINE_AIRS_TUCK } from "./EQUINE_AIRS_TUCK";
import { EQUINE_COURBETTE_LEAP } from "./EQUINE_COURBETTE_LEAP";
import { shiftEquineAirsGoal } from "./shiftEquineAirsGoal";
import { shiftEquineAirsState } from "./shiftEquineAirsState";

/**
 * The courbette, from the levade it starts and ends with.
 * @param body The prepared solver.
 * @param cue The courbette.
 * @param levade The levade planned from the same start over the courbette's
 * phases.
 * @returns The courbette's plan, ending displaced forward by its leaps.
 * @throws {RangeError} For a leap count that is not a positive whole number.
 */
export function courbetteEquineAirs<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  cue: AutoMovieArchetypeEquineStanceCue.ICourbette,
  levade: IEquineStanceRowsPlan,
): IEquineStanceRowsPlan {
  if (!Number.isInteger(cue.leaps) || cue.leaps <= 0)
    throw new RangeError(
      "A courbette takes a positive whole number of leaps",
    );
  const forward: IAutoMovieVector3 = alongEquineStanceSupport(
    levade.start.trunk,
    { x: 0, y: 0, z: EQUINE_COURBETTE_LEAP },
  );
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    forward,
    cue.leaps,
  );
  const held: IEquineBodyPoseGoal = levade.goal(1);
  const period: number = cue.hold / cue.leaps;
  const apex: number = (AutoMovieEngineGravity.STANDARD * period * period) / 8;
  const hind: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
    "leftHind",
    "rightHind",
  ];
  return {
    cue,
    start: levade.start,
    end: shiftEquineAirsState(levade.start, travel),
    keys: levade.keys,
    events: levade.events,
    goal: (share: number): IEquineBodyPoseGoal =>
      share <= 1
        ? levade.goal(share)
        : shiftEquineAirsGoal(levade.goal(2 - share), travel),
    hold: (seconds: number): IEquineBodyPoseGoal => {
      const k: number = Math.min(cue.leaps - 1, Math.floor(seconds / period));
      const u: number = Math.min(1, seconds / period - k);
      const base: IEquineBodyPoseGoal = shiftEquineAirsGoal(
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
