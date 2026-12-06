import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import type { EquineStanceRowsPitched } from "./EquineStanceRowsPitched";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { foldedEquineStanceSupport } from "./foldedEquineStanceSupport";
import { headingEquineStanceSupport } from "./headingEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { ZERO } from "../world-axes/ZERO";

import { EQUINE_STANCE_FOLDS } from "./EQUINE_STANCE_FOLDS";
import { EQUINE_STANCE_GATHER } from "./EQUINE_STANCE_GATHER";
import { EQUINE_STANCE_LOAD } from "./EQUINE_STANCE_LOAD";

/**
 * A rear or a buck: gather onto the supports that stay, then pitch about them
 * with the released pair folded.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The rear or the buck.
 * @returns Its plan, returning to the start.
 */
export function pitchEquineStanceRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: EquineStanceRowsPitched,
): IEquineStanceRowsPlan {
  const rear: boolean = cue.kind === "rear";
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(
    start.trunk,
  );
  function joint(end: "Fore" | "Hind"): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        body.chains[`left${end}`][0]!,
        body.chains[`right${end}`][0]!,
      ),
      0.5,
    );
  }
  const shoulders: IAutoMovieVector3 = joint("Fore");
  const hips: IAutoMovieVector3 = joint("Hind");
  const span: number = Math.abs(shoulders.z - hips.z);

  // The gather pitches about the pair that stays at rest, lowering the other end by the gather.
  const lowered: number =
    (Math.asin(EQUINE_STANCE_GATHER / span) * 180) / Math.PI;
  const signed: number = rear ? lowered : -lowered;
  const rest: IAutoMovieVector3 = pointEquineBodyPose(
    start.trunk,
    rear ? shoulders : hips,
  );
  function gather(degrees: number): AutoMovieArchetypeFrame.IMotion {
    return AutoMovieArchetypeFrame.chain(
      turnEquineBodyPose(degrees, 0, rest, ZERO, heading),
      start.trunk,
    );
  }
  const gathered: AutoMovieArchetypeFrame.IMotion = gather(signed);
  const released: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = rear
    ? ["leftFore", "rightFore"]
    : ["leftHind", "rightHind"];
  // Each released limb with its chain at release.
  const chains: readonly (readonly [
    AutoMovieArchetypeQuadrupedBody.Limb,
    readonly IAutoMovieVector3[],
  ])[] = released.map(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): readonly [
      AutoMovieArchetypeQuadrupedBody.Limb,
      readonly IAutoMovieVector3[],
    ] => [
      limb,
      body.chain(limb, gathered, {
        kind: "placed",
        anchor: start.anchors[limb],
        fold: 0,
      }),
    ],
  );
  const folds: readonly [number, number, number, number] = rear
    ? EQUINE_STANCE_FOLDS.rear
    : EQUINE_STANCE_FOLDS.kick;
  const pivot: IAutoMovieVector3 = pointEquineBodyPose(
    gathered,
    rear ? hips : shoulders,
  );
  const target: number = rear ? cue.pitch : -cue.pitch;
  const time: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(EQUINE_STANCE_LOAD);
  return {
    cue,
    start,
    end: start,
    keys: [EQUINE_STANCE_LOAD, 1],
    events: released.flatMap(
      (
        limb: AutoMovieArchetypeQuadrupedBody.Limb,
      ): IEquineStanceRowsEvent[] => [
        { label: `${limb}Off`, entry: true, time },
        { label: `${limb}On`, entry: false, time },
      ],
    ),
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share <= EQUINE_STANCE_LOAD)
        return {
          trunk: gather((signed * share) / EQUINE_STANCE_LOAD),
          limbs: placedEquineStanceSupport(start.anchors),
        };
      const lift: number =
        (share - EQUINE_STANCE_LOAD) / (1 - EQUINE_STANCE_LOAD);
      const limbs: Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        EquineBodyPoseLimb
      > = placedEquineStanceSupport(start.anchors);
      for (const [limb, chain] of chains)
        limbs[limb] = foldedEquineStanceSupport(chain, folds, lift);
      return {
        trunk: AutoMovieArchetypeFrame.chain(
          turnEquineBodyPose(
            (target - signed) * lift,
            0,
            pivot,
            ZERO,
            heading,
          ),
          gathered,
        ),
        limbs,
      };
    },
  };
}
