import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
  AutoMovieEngineWind,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanTrunkPosePivot } from "../trunk-pose/prepareHumanTrunkPosePivot";
import { prepareMotionIntervalProgress } from "../phase-clock/prepareMotionIntervalProgress";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanWater } from "../../perform/AutoMovieMotionHumanWater";
import { SNOW_PER_METRE as HUMAN_MEDIUM_WALK_DATA_SNOW_PER_METRE } from "./human-medium-walk-data/SNOW_PER_METRE";
import { TERRAIN as HUMAN_MEDIUM_WALK_DATA_TERRAIN } from "./human-medium-walk-data/TERRAIN";
import { WADE_DEPTH as HUMAN_MEDIUM_WALK_DATA_WADE_DEPTH } from "./human-medium-walk-data/WADE_DEPTH";
import { WADE_SHARE as HUMAN_MEDIUM_WALK_DATA_WADE_SHARE } from "./human-medium-walk-data/WADE_SHARE";
import { CLEARANCE as HUMAN_MEDIUM_WALK_DATA_CLEARANCE } from "./human-medium-walk-data/CLEARANCE";

/**
 * Bind the entry body and media for a level route. Water uses the calibrated
 * speed law in carrier/internal/HumanMediumWalk.ts and Engine's Jolt-derived
 * segment drag. The directional tilt uses the force angle of Trunk.lean.
 *
 * @see https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/shape-effects-on-drag-2/
 */
export function prepareStepMedium(
  { body, entry }: IAutoMovieMotionHumanActionContext,
  media: readonly Medium[],
): (gait: IAutoMovieMotionHumanWalkGait, from: IAutoMovieVector3, to: IAutoMovieVector3) => IStepMedium {
  if (media.length === 0) return (gait) => ({ gait, apply: unchanged });
  const { measure }: typeof body = body;
  const gl: number = AutoMovieEngineGravity.STANDARD * measure.hipHeight;
  const weight: number = body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  const floor: number = (entry.feet.left.ankle.y + entry.feet.right.ankle.y) / 2 - measure.ankleHeight;
  const water: Extract<Medium, { type: "water" }>[] = [];
  const wind: Extract<Medium, { type: "wind" }>[] = [];
  let terrain: number = 1;
  let depth: number = 0;
  for (const medium of media) {
    if (medium.type === "wind") wind.push(medium);
    else if (medium.type === "water") {
      AutoMovieMotionHumanRefusal.Bound.within(
        "medium.depth",
        medium.depth,
        0,
        measure.shoulderHeight,
        "m",
      );
      if (medium.depth > 0) water.push(medium);
    } else {
      AutoMovieMotionHumanRefusal.Bound.within(
        "medium.depth",
        medium.depth,
        0,
        medium.type === "ice" ? 0 : measure.shank,
        "m",
      );
      if (medium.friction !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: "medium.friction", value: medium.friction,
          reason: "the level gait does not solve friction-limited contacts",
          fix: "omit friction, or use a contact command that admits a friction bound",
        });
      depth = Math.max(depth, medium.depth);
      if (medium.type === "snow") terrain = Math.max(terrain, 1 + HUMAN_MEDIUM_WALK_DATA_SNOW_PER_METRE * medium.depth);
      else if (medium.type !== "ice") terrain = Math.max(terrain, HUMAN_MEDIUM_WALK_DATA_TERRAIN[medium.type]);
    }
  }
  const bones: IAutoMovieResolvedBones | undefined = water.length === 0
    ? undefined
    : body.poseResolution.resolveMap(entry.pose);
  const wet: readonly Forces[] = water.map(({ depth: level }) =>
    AutoMovieMotionHumanWater.prepareForces(body, { surface: floor + level }),
  );
  const calibration: number = bones === undefined ? 0 :
    AutoMovieEngineVector3.length(AutoMovieMotionHumanWater.prepareForces(body, {
      surface: floor + HUMAN_MEDIUM_WALK_DATA_WADE_DEPTH,
    })(bones, { x: 0, y: 0, z: 1 }).drag);
  const groundPace: number = 1 / Math.sqrt(terrain);
  const pace: number = wet.reduce((current: number, forces: Forces): number => {
    const drag: number = AutoMovieEngineVector3.length(
      forces(bones!, FORWARD).drag,
    );
    return drag === 0
      ? current
      : Math.min(
          current,
          HUMAN_MEDIUM_WALK_DATA_WADE_SHARE * Math.sqrt(calibration / drag),
        );
  }, groundPace);
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> = prepareHumanTrunkPosePivot(
    body,
  );
  // Approximate the trunk's frontal section as a rectangle. Cd = 1.28 is
  // NASA Glenn's normal flat-plate coefficient. The engine owns the force law.
  const area: number = measure.shoulderHalfWidth * 2 * (measure.shoulderHeight - measure.hipHeight);
  return (gait, from, to): IStepMedium => {
    const delta: IAutoMovieVector3 = {
      x: to.x - from.x,
      y: 0,
      z: to.z - from.z,
    };
    const distance: number = Math.hypot(delta.x, delta.z);
    if (distance === 0) return { gait, apply: unchanged };
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      delta,
      1 / distance,
    );
    const froude: number = gait.froude * pace * pace;
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      direction,
      Math.sqrt(froude * gl),
    );
    let force: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    wet.forEach((forces: Forces, index: number): void => {
      force = AutoMovieEngineVector3.add(force, forces(bones!, AutoMovieEngineVector3.subtract(velocity, water[index]!.current ?? ZERO)).drag);
    });
    for (const { velocity: air } of wind)
      force = AutoMovieEngineVector3.add(force, AutoMovieEngineWind.force({
        velocity, air, normal: direction, area, drag: 1.28, lift: 0, twoSided: true,
      }));
    const horizontal: number = Math.hypot(force.x, force.z);
    const into: IAutoMovieVector3 = horizontal === 0
      ? ZERO
      : AutoMovieEngineVector3.scale(
          { ...force, y: 0 },
          -Math.atan2(horizontal, weight) * 180 / (Math.PI * horizontal),
        );
    return {
      gait: {
        ...gait,
        froude,
        ...(depth === 0 ? {} : {
          lift: gait.lift + depth / measure.hipHeight,
          toeClearance: depth + HUMAN_MEDIUM_WALK_DATA_CLEARANCE,
        }),
      },
      apply(plan): IAutoMovieMotionHumanActionPlan {
        if (horizontal === 0 || plan.end === 0) return plan;
        const first: number = plan.events.find((event) => /HeelStrike\d+$/.test(event.name))?.time ?? plan.end / 2;
        const ramp: number = Math.min(first > 0 ? first : plan.end / 2, plan.end / 2);
        const entering: (t: number) => number = prepareMotionIntervalProgress(0, ramp);
        const leaving: (t: number) => number = prepareMotionIntervalProgress(plan.end - ramp, plan.end);
        function lean(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
          return (t, projection, evaluation) => {
            const posture = read(t, projection, evaluation);
            const share: number = entering(t) - leaving(t);
            const yaw: number = posture.yaw * Math.PI / 180;
            return pivot(posture, {
              pitch: share * (into.x * Math.sin(yaw) + into.z * Math.cos(yaw)),
              roll: share * (-into.x * Math.cos(yaw) + into.z * Math.sin(yaw)),
            });
          };
        }
        return {
          ...plan,
          posture: lean(plan.posture),
          preparePosture: (channels: readonly AutoMovieMotionHumanChannel[]) =>
            lean(plan.preparePosture?.(channels) ?? plan.posture),
        };
      },
    };
  };
}
type Medium = IAutoMovieMotionHumanStep.IMedium;

type Forces = ReturnType<typeof AutoMovieMotionHumanWater.prepareForces>;

interface IStepMedium {
  gait: IAutoMovieMotionHumanWalkGait;
  apply(plan: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan;
}

/** Keep an unmodified gait plan. */
function unchanged(plan: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
  return plan;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
