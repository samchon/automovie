import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import { ZERO } from "../world-axes/ZERO";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { alongEquineStanceSupport } from "./alongEquineStanceSupport";
import { headingEquineStanceSupport } from "./headingEquineStanceSupport";
import { loweringEquineCampOut } from "./loweringEquineCampOut";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "./prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

import { EQUINE_CAMP_OUT_BACK } from "./EQUINE_CAMP_OUT_BACK";
import { EQUINE_STANCE_HINDS } from "./EQUINE_STANCE_HINDS";
import { EQUINE_CAMP_OUT_LIFT } from "./EQUINE_CAMP_OUT_LIFT";
import { EQUINE_CAMP_OUT_LOWER } from "./EQUINE_CAMP_OUT_LOWER";
import { EQUINE_STANCE_LOAD } from "./EQUINE_STANCE_LOAD";

/*
 * The camped-out stance of urination: the hindquarters lowered, then each hind
 * hoof stepped back in turn.
 *
 * A hind limb standing square is nearly straight, so stepping its hoof back
 * with the hips where they were would take it out of its reach. The
 * hindquarters are first lowered by pitching the trunk up about the shoulders,
 * through the least angle that brings each hind's hip to within its halt
 * distance of its stepped-back ankle, less `EQUINE_CAMP_OUT_ROOM`: a
 * circle-to-point distance on the sagittal plane, solved in closed form by the
 * law of cosines. Each hind then steps back like any lifted hoof, the weight
 * first moved inside the other three (`transferEquineStanceSupport`). The exit
 * plays the entry back. The step length, swing height and room are authored.
 */
/**
 * Plan the camped-out stance from a state.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The camp row.
 * @returns Its plan, returning to the start.
 */
export function planEquineCampOut<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.ICamp,
): IEquineStanceRowsPlan {
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(
    start.trunk,
  );
  const offset: IAutoMovieVector3 = alongEquineStanceSupport(start.trunk, {
    x: 0,
    y: 0,
    z: -EQUINE_CAMP_OUT_BACK,
  });
  const shoulders: IAutoMovieVector3 = pointEquineBodyPose(
    start.trunk,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        body.chains.leftFore[0]!,
        body.chains.rightFore[0]!,
      ),
      0.5,
    ),
  );
  const pitch: number = Math.max(
    ...EQUINE_STANCE_HINDS.map(
      (limb: AutoMovieArchetypeQuadrupedBody.Limb): number =>
        loweringEquineCampOut(body, start, limb, offset, shoulders, heading),
    ),
  );
  const lowered: AutoMovieArchetypeFrame.IMotion =
    AutoMovieArchetypeFrame.chain(
      turnEquineBodyPose(pitch, 0, shoulders, ZERO, heading),
      start.trunk,
    );
  let stepped: IEquineStanceRowsState = {
    trunk: lowered,
    anchors: start.anchors,
  };
  const states: IEquineStanceRowsState[] = [stepped];
  const loads: AutoMovieArchetypeFrame.IMotion[] = [];
  for (const limb of EQUINE_STANCE_HINDS) {
    const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
      stepped.trunk,
      transferEquineStanceSupport(body, stepped, limb),
    );
    loads.push(loaded);
    stepped = {
      trunk: loaded,
      anchors: {
        ...stepped.anchors,
        [limb]: AutoMovieEngineVector3.add(stepped.anchors[limb], offset),
      },
    };
    states.push(stepped);
  }
  const half: number =
    (1 - EQUINE_CAMP_OUT_LOWER) / EQUINE_STANCE_HINDS.length;
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const timeOf: (travel: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  const transfers: readonly ReturnType<
    typeof prepareBlendEquineStanceSupport
  >[] = loads.map(
    (
      motion: AutoMovieArchetypeFrame.IMotion,
      index: number,
    ): ReturnType<typeof prepareBlendEquineStanceSupport> =>
      prepareBlendEquineStanceSupport(states[index]!.trunk, motion),
  );
  const arcs: readonly ((share: number) => IAutoMovieVector3)[] =
    EQUINE_STANCE_HINDS.map(
      (
        limb: AutoMovieArchetypeQuadrupedBody.Limb,
        index: number,
      ): ((share: number) => IAutoMovieVector3) =>
        prepareArcEquineStanceSupport(
          states[index]!.anchors[limb],
          states[index + 1]!.anchors[limb],
          EQUINE_CAMP_OUT_LIFT,
        ),
    );
  return {
    cue,
    start,
    end: start,
    keys: [
      EQUINE_CAMP_OUT_LOWER,
      ...EQUINE_STANCE_HINDS.flatMap(
        (_: AutoMovieArchetypeQuadrupedBody.Limb, k: number): number[] => [
          EQUINE_CAMP_OUT_LOWER + (k + EQUINE_STANCE_LOAD) * half,
          EQUINE_CAMP_OUT_LOWER + (k + (1 + EQUINE_STANCE_LOAD) / 2) * half,
          EQUINE_CAMP_OUT_LOWER + (k + 1) * half,
        ],
      ),
    ],
    events: EQUINE_STANCE_HINDS.flatMap(
      (
        limb: AutoMovieArchetypeQuadrupedBody.Limb,
        k: number,
      ): IEquineStanceRowsEvent[] => [
        {
          label: `${limb}Off`,
          entry: true,
          time: timeOf(EQUINE_CAMP_OUT_LOWER + (k + EQUINE_STANCE_LOAD) * half),
        },
        {
          label: `${limb}On`,
          entry: true,
          time: timeOf(EQUINE_CAMP_OUT_LOWER + (k + 1) * half),
        },
      ],
    ),
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share <= EQUINE_CAMP_OUT_LOWER)
        return {
          trunk: AutoMovieArchetypeFrame.chain(
            turnEquineBodyPose(
              (pitch * share) / EQUINE_CAMP_OUT_LOWER,
              0,
              shoulders,
              ZERO,
              heading,
            ),
            start.trunk,
          ),
          limbs: placedEquineStanceSupport(start.anchors),
        };
      const step: number = (share - EQUINE_CAMP_OUT_LOWER) / half;
      const k: number = Math.min(
        EQUINE_STANCE_HINDS.length - 1,
        Math.floor(step),
      );
      const local: number = step - k;
      const before: IEquineStanceRowsState = states[k]!;
      const limb: AutoMovieArchetypeQuadrupedBody.Limb =
        EQUINE_STANCE_HINDS[k]!;
      if (local <= EQUINE_STANCE_LOAD)
        return {
          trunk: transfers[k]!(local / EQUINE_STANCE_LOAD),
          limbs: placedEquineStanceSupport(before.anchors),
        };
      return {
        trunk: loads[k]!,
        limbs: {
          ...placedEquineStanceSupport(before.anchors),
          [limb]: {
            kind: "placed",
            anchor: arcs[k]!(
              eased((local - EQUINE_STANCE_LOAD) / (1 - EQUINE_STANCE_LOAD)),
            ),
            fold: 0,
          },
        },
      };
    },
  };
}
