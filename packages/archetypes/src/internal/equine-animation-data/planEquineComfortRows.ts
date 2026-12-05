import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import { planEquineCampOut as equineCampOutPlan } from "../equine-footing/planEquineCampOut";
import { cowKickEquineHoofRows } from "../equine-footing/cowKickEquineHoofRows";
import { pawEquineHoofRows } from "../equine-footing/pawEquineHoofRows";
import { stampEquineHoofRows } from "../equine-footing/stampEquineHoofRows";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import { alongEquineStanceSupport } from "../equine-footing/alongEquineStanceSupport";
import { headingEquineStanceSupport } from "../equine-footing/headingEquineStanceSupport";
import { movedEquineStanceSupport } from "../equine-footing/movedEquineStanceSupport";
import { placedEquineStanceSupport } from "../equine-footing/placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "../equine-footing/prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "../equine-footing/prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "../equine-footing/transferEquineStanceSupport";

/**
 * Plan one comfort row from a state.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The row.
 * Returns: Its plan, returning to the start.
 * For a paw whose strokes are not a positive whole
 * number.
 */
export function planEquineComfortRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.Row,
): IEquineStanceRowsPlan {
  if (cue.kind === "rest") return rest(body, start, cue);
  if (cue.kind === "paw") return pawEquineHoofRows(body, start, cue);
  if (cue.kind === "stamp") return stampEquineHoofRows(body, start, cue);
  if (cue.kind === "cowKick") return cowKickEquineHoofRows(body, start, cue);
  if (cue.kind === "shake") return shake(body, start, cue);
  return equineCampOutPlan(body, start, cue);
}

/**
 * The standing rest: load the locked hind, tilt the hips about its hip joint
 * and set the resting hoof down on its toe.
 */
function rest<Id extends string, D extends string>(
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
  const roll: number = cue.side === "left" ? -REST.tilt : REST.tilt;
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
      AutoMovieEngineQuaternion.prepareAxisAngle(lateral)(REST.tip),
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
        z: REST.forward,
      }),
    ),
    {
      x: 0,
      y: body.sole(resting, tipped(1)) - body.sole(resting, flat),
      z: 0,
    },
  );
  const arc: (share: number) => IAutoMovieVector3 =
    prepareArcEquineStanceSupport(from, to, REST.arc);
  const load: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(start.trunk, loaded);
  const time: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(LOAD);
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    cue,
    start,
    end: start,
    keys: [LOAD, (1 + LOAD) / 2, 1],
    events: [
      { label: `${resting}Off`, entry: true, time },
      { label: `${resting}Toe`, entry: true, time: 1 },
      { label: `${resting}On`, entry: false, time },
    ],
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share <= LOAD)
        return {
          trunk: load(share / LOAD),
          limbs: placedEquineStanceSupport(start.anchors),
        };
      const s: number = eased(
        (share - LOAD) / (1 - LOAD),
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

/**
 * A trunk shake: whole roll cycles over four planted hooves through the hold.
 */
function shake<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.IShake,
): IEquineStanceRowsPlan {
  const heading: IAutoMovieQuaternion = headingEquineStanceSupport(
    start.trunk,
  );
  const pivot: IAutoMovieVector3 = pointEquineBodyPose(
    start.trunk,
    AutoMovieEngineVector3.scale(
      AutoMovieArchetypeQuadrupedBody.LIMBS.reduce(
        (
          sum: IAutoMovieVector3,
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ) => AutoMovieEngineVector3.add(sum, body.chains[limb][0]!),
        ZERO,
      ),
      1 / AutoMovieArchetypeQuadrupedBody.LIMBS.length,
    ),
  );
  const cycles: number = Math.max(1, Math.round(cue.hold * SHAKE.hertz));
  const still: IEquineBodyPoseGoal = {
    trunk: start.trunk,
    limbs: placedEquineStanceSupport(start.anchors),
  };
  return {
    cue,
    start,
    end: start,
    keys: [1],
    events: [],
    goal: (): IEquineBodyPoseGoal => still,
    fixedGoal: true,
    hold: (t: number): IEquineBodyPoseGoal => ({
      trunk: AutoMovieArchetypeFrame.chain(
        turnEquineBodyPose(
          0,
          SHAKE.roll * Math.sin((2 * Math.PI * cycles * t) / cue.hold),
          pivot,
          ZERO,
          heading,
        ),
        start.trunk,
      ),
      limbs: still.limbs,
    }),
  };
}

/**
 * The zero vector.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * The share of a lifting row's entry spent moving the weight off the hoof
 * before it leaves the floor: authored.
 */
const LOAD: number = 0.35;

/**
 * A resting hind hoof's tip onto its toe, its terminal bar's lower end turned
 * this many degrees behind vertical so the rim's front is lowest; its forward
 * set and lift, metres; the hips' tilt, degrees: authored.
 */
const REST: Readonly<IRestShape> = {
  tip: 20,
  forward: 0.05,
  tilt: 3,
  arc: 0.04,
};

/**
 * A trunk shake's roll, degrees, and rate, Hz: authored.
 */
const SHAKE: Readonly<IShakeShape> = { roll: 6, hertz: 3 };

/**
 * The standing rest's authored shape.
 */
interface IRestShape {
  /**
   * Degrees behind vertical the resting hoof's terminal bar points down.
   */
  tip: number;

  /**
   * Metres it is set forward.
   */
  forward: number;

  /**
   * Degrees the hips tilt to the resting side.
   */
  tilt: number;

  /**
   * Metres it is lifted on its way.
   */
  arc: number;
}

/**
 * The trunk shake's authored shape.
 */
interface IShakeShape {
  /**
   * Degrees of roll.
   */
  roll: number;

  /**
   * Rolls per second.
   */
  hertz: number;
}
