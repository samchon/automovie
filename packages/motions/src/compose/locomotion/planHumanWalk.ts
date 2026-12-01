import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IHumanWalkPlan } from "./IHumanWalkPlan";
import { WalkPath } from "./WalkPath";
import type { IHumanWalkStep } from "./IHumanWalkStep";
import type { IHumanWalkPrint } from "./IHumanWalkPrint";

/*
 * A walk's footfalls along a floor path in whole steps, ending with the feet
 * side by side, in closed form.
 *
 * People of different leg length walk alike at equal Froude number
 * `Fr = v^2 / (g l)`, `l` the hip height (Alexander 1984). A step is
 * `1.2 l Fr^(1/4)` (Grieve and Gear 1966), at most the two legs' reach at the
 * hip's range; the count is rounded up and each step keeps the pace's period.
 * A foot swings 40 % of its stride, so a double support lasts a tenth of it
 * (Perry and Burnfield). The comfortable pace is Froude 0.25, the metabolic
 * minimum (PMID 21653821); a walk becomes a run past 0.5 (Alexander 1984).
 */
export function planHumanWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
): IPlannedWalk | IAutoMovieMotionHumanMeasureFailure {
  const hip: number = context.body.measure.hipHeight;
  const weight: number = AutoMovieEngineGravity.STANDARD * hip;
  const speed: number =
    typeof props.speed === "number"
      ? props.speed
      : Math.sqrt(FROUDE[props.speed ?? "normal"] * weight);
  const fastest: number = Math.sqrt(FASTEST * weight);
  if (!(speed > 0 && speed <= fastest))
    return {
      success: false,
      kind: "parameter",
      axis: "speed",
      value: speed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: fastest,
        unit: "m/s",
        open: "minimum",
      },
      reason: `this body walks at up to ${fastest.toFixed(2)} m/s, and ${speed} m/s was asked`,
      fix: "walk slower, or use the run mode",
    };
  const full: number =
    (props.stride ?? 1) *
    hip *
    Math.min(LONGEST, 1.2 * Math.pow((speed * speed) / weight, 0.25));
  const floor: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
    context.entry.posture.root,
  );
  const path: WalkPath = new WalkPath([floor, ...(props.path ?? [floor])]);
  const count: number =
    path.length === 0
      ? 2 * (props.cycles ?? 1)
      : Math.max(1, Math.ceil(path.length / full));
  const period: number = full / speed;
  const stride: number = path.length / count;
  const lead: AutoMovieHumanSide =
    props.lead ?? trailing(context, facing(context, props, path, 0, full));
  const steps: readonly IHumanWalkStep[] = Array.from(
    { length: count + 1 },
    (_unused: unknown, i: number): IHumanWalkStep => {
      const side: AutoMovieHumanSide = i % 2 === 0 ? lead : OTHER[lead];
      const along: number = Math.min(i + 1, count) * stride;
      const middle: number = (Math.min(i, count) * stride + along) / 2;
      const heading: number = facing(context, props, path, middle, full);
      const yaw: number = facing(context, props, path, along, full);
      return {
        side,
        ankle: ankleAt(context, side, path.at(along), yaw),
        yaw,
        lifts: i * period,
        lands: (i + SWING) * period,
        middle: path.at(middle),
        heading,
      };
    },
  );
  return {
    success: true,
    plan: {
      period,
      stride,
      seconds: (count + SWING) * period,
      entered: [entered(context, lead), entered(context, OTHER[lead])],
      steps,
    },
  };
}

/*
 * A walk planned.
 */
export interface IPlannedWalk {
  /*
   * Planned.
   */
  success: true;

  /*
   * The footfalls.
   */
  plan: IHumanWalkPlan;
}

/*
 * The body's heading at a distance along the path: the arrival's at its end,
 * else the heading or the point asked, else the path's over a step, else the
 * entry's where there is no path.
 */
function facing(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  path: WalkPath,
  along: number,
  step: number,
): number {
  if (props.face !== undefined && along >= path.length) return props.face;
  if (typeof props.facing === "object" && props.facing.type === "yaw")
    return props.facing.yaw;
  if (typeof props.facing === "object" && props.facing.type === "world") {
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      props.facing.transform.position,
      path.at(along),
    );
    return (Math.atan2(toward.x, toward.z) * 180) / Math.PI;
  }
  return path.length === 0
    ? context.entry.posture.yaw
    : path.heading(along, step / 2);
}

/*
 * A foot's ankle when the body stands at a floor point facing `yaw`.
 */
function ankleAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
  yaw: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    point,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
      context.body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!,
    ),
  );
}

/*
 * The stance a foot enters in.
 */
function entered(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IHumanWalkPrint {
  const foot: IAutoMovieMotionHumanEntryState.IFoot = context.entry.feet[side];
  return {
    side,
    ankle: foot.ankle,
    yaw: humanPostureHeadingAngles(foot.rotation).yaw,
  };
}

/*
 * The foot that leads off: the one in the air, else the one farther back along
 * the way, the right when they stand level.
 */
function trailing(
  context: IAutoMovieMotionHumanActionContext,
  yaw: number,
): AutoMovieHumanSide {
  const feet: IAutoMovieMotionHumanEntryState["feet"] = context.entry.feet;
  if (!feet.left.planted) return "left";
  if (!feet.right.planted) return "right";
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
    { x: 0, y: 0, z: 1 },
  );
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(feet.right.ankle, feet.left.ankle),
    forward,
  ) > 0
    ? "left"
    : "right";
}

/*
 * Each foot's other.
 */
const OTHER: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanSide>> = {
  left: "right",
  right: "left",
};

/*
 * A swing's share of a step's period: 40 % of the stride's two (Perry and
 * Burnfield).
 */
const SWING: number = 0.8;

/*
 * Each pace's Froude number: the metabolic minimum of ordinary limbs (PMID
 * 21653821) and the slow and fast outdoor paces of healthy adults, 0.82 and
 * 1.72 m/s at the reference hip of 0.93 m (Murtagh et al. 2021, Sports Med
 * 51:125).
 */
const FROUDE: Readonly<Record<IAutoMovieMotionHumanGait.WalkPace, number>> = {
  slow: (0.82 * 0.82) / (AutoMovieEngineGravity.STANDARD * 0.93),
  normal: 0.25,
  fast: (1.72 * 1.72) / (AutoMovieEngineGravity.STANDARD * 0.93),
};

/*
 * The Froude number past which a walk becomes a run (Alexander 1984).
 */
const FASTEST: number = 0.5;

/*
 * The longest step, hip heights: the trailing thigh at the hip's 30 degrees of
 * extension less a 2 degree margin, the leading one at its 20 degrees of
 * flexion at contact (Perry and Burnfield).
 */
const LONGEST: number =
  Math.sin((28 * Math.PI) / 180) + Math.sin((20 * Math.PI) / 180);
