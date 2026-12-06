import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import { alongEquineStanceSupport } from "../equine-footing/alongEquineStanceSupport";
import { headingEquineStanceSupport } from "../equine-footing/headingEquineStanceSupport";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";
import { placedEquineStanceSupport } from "../equine-footing/placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "../equine-footing/prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "../equine-footing/prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "../equine-footing/transferEquineStanceSupport";
import { ZERO } from "../world-axes/ZERO";
import { EQUINE_COMFORT_LOAD } from "./EQUINE_COMFORT_LOAD";
import { EQUINE_COMFORT_REST } from "./EQUINE_COMFORT_REST";

/**
 * The standing rest: load the locked hind, tilt the hips about its hip joint
 * and set the resting hoof down on its toe.
 */
export function restEquineComfortRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.IRest,
): IEquineStanceRowsPlan {
  const resting: AutoMovieArchetypeQuadrupedBody.Limb = `${cue.side}Hind`;
  const locked: AutoMovieArchetypeQuadrupedBody.Limb =
    cue.side === "left" ? "rightHind" : "leftHind";
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(
    start.trunk,
  );
  const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
    start.trunk,
    transferEquineStanceSupport(body, start, resting),
  );
  const pivot: IAutoMovieVector3 = pointEquineBodyPose(
    loaded,
    body.chains[locked][0]!,
  );
  const roll: number =
    cue.side === "left" ? -EQUINE_COMFORT_REST.tilt : EQUINE_COMFORT_REST.tilt;
  const flat: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    body.chains[resting][4]!,
    body.chains[resting][3]!,
  );
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const toe: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    flat,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(lateral)(
        EQUINE_COMFORT_REST.tip,
      ),
      {
        x: 0,
        y: -1,
        z: 0,
      },
    ),
  );
  const tip: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp({ x: 0, y: 0, z: 0, w: 1 }, toe);
  function tipped(share: number): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(tip(share), flat);
  }
  const from: IAutoMovieVector3 = start.anchors[resting];
  const to: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      from,
      alongEquineStanceSupport(start.trunk, {
        x: 0,
        y: 0,
        z: EQUINE_COMFORT_REST.forward,
      }),
    ),
    {
      x: 0,
      y: body.sole(resting, tipped(1)) - body.sole(resting, flat),
      z: 0,
    },
  );
  const arc: (share: number) => IAutoMovieVector3 =
    prepareArcEquineStanceSupport(from, to, EQUINE_COMFORT_REST.arc);
  const load: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(start.trunk, loaded);
  const time: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(EQUINE_COMFORT_LOAD);
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    cue,
    start,
    end: start,
    keys: [EQUINE_COMFORT_LOAD, (1 + EQUINE_COMFORT_LOAD) / 2, 1],
    events: [
      { label: `${resting}Off`, entry: true, time },
      { label: `${resting}Toe`, entry: true, time: 1 },
      { label: `${resting}On`, entry: false, time },
    ],
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share <= EQUINE_COMFORT_LOAD)
        return {
          trunk: load(share / EQUINE_COMFORT_LOAD),
          limbs: placedEquineStanceSupport(start.anchors),
        };
      const s: number = eased(
        (share - EQUINE_COMFORT_LOAD) / (1 - EQUINE_COMFORT_LOAD),
      );
      return {
        trunk: AutoMovieArchetypeFrame.chain(
          turnEquineBodyPose(0, roll * s, pivot, ZERO, heading),
          loaded,
        ),
        limbs: {
          ...placedEquineStanceSupport(start.anchors),
          [resting]: {
            kind: "placed",
            anchor: arc(s),
            fold: 0,
            direction: tipped(s),
          },
        },
      };
    },
  };
}
