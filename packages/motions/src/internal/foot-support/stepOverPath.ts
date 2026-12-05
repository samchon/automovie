import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionParams,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STAND_TOE_OUT } from "./STAND_TOE_OUT";
import { prepareStandFeet } from "./prepareStandFeet";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "./HumanFootRotation";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootRotation } from "./prepareHumanFootRotation";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { stepOverLanding } from "../obstacle-clearance/stepOverLanding";
import { stepOverPathSwing } from "../obstacle-clearance/stepOverPathSwing";
import type { IClock as IStepOverPathClock } from "./step-over-path/IClock";
import type { IObstacle as IHumanObstacleObstacle } from "../obstacle-clearance/human-obstacle/IObstacle";
import type { IPlan as IStepOverPathPlan } from "./step-over-path/IPlan";
import type { ILanding as IStepOverLandingLanding } from "../obstacle-clearance/step-over-landing/ILanding";
import type { IWindow } from "./step-over-path/IWindow";
import type { ISwing as IStepOverPathSwingSwing } from "../obstacle-clearance/step-over-path-swing/ISwing";
import { PUSH as STEP_OVER_PUSH } from "../body-kinematics/step-over/PUSH";
import type { IOfFootAtResult } from "./step-over-path/IOfFootAtResult";

/**
 * The footprints, timing and swings of a step over.
 * @param context The action's context.
 * @returns What the plan's pelvis and postures read: the body, the feet's
 * sides, the heading, the start, the footprints, the timing and the feet at a
 * second.
 * When the prop declares no edge or depth, or the
 * obstacle is too far, behind, too high or too deep to cross in one step.
 */
export function stepOverPath(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanActionParams["stepOver"]
  >,
  clock: IStepOverPathClock,
  obstacle: IHumanObstacleObstacle,
): IStepOverPathPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const lead: AutoMovieHumanSide = context.params.lead ?? "right";
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const yaw: number = context.entry.posture.yaw;
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    prepareStandFeet(body)(context.entry, yaw).flat;
  const origin: IAutoMovieVector3 = {
    x: (feet.left.x + feet.right.x) / 2,
    y: (feet.left.y + feet.right.y) / 2 - m.ankleHeight,
    z: (feet.left.z + feet.right.z) / 2,
  };
  const frame: IAutoMovieMotionHumanFrame = { origin, yaw };
  const framed: IHumanFramePrepared = prepareHumanFrame(frame);
  const near: number = framed.local(obstacle.at).z;
  const leg: number = m.thigh + m.shank;

  // A foot whose toe already stands over the near side starts inside the
  // obstacle: the nearest admitted near side is the farther toe as entered.
  const toes: number = Math.max(
    framed.local(
      prepareHumanFootPoint(body, "left", "toe")()(context.entry.feet.left),
    ).z,
    framed.local(
      prepareHumanFootPoint(body, "right", "toe")()(context.entry.feet.right),
    ).z,
  );
  if (near < toes || near > leg)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "obstacle",
      value: near,
      feasible: {
        kind: "range",
        minimum: toes,
        maximum: leg,
        unit: "m",
      },
      reason: `the obstacle's near side is ${near.toFixed(3)} m ahead; stand ${toes.toFixed(3)} to ${leg.toFixed(3)} m before it`,
      fix: "stand before the obstacle within that distance of its near side",
    });
  if (obstacle.height > HIGH * m.hipHeight)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "obstacle",
      value: obstacle.height,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HIGH * m.hipHeight,
        unit: "m",
      },
      reason: `an obstacle ${obstacle.height.toFixed(3)} m high is above the ${(HIGH * m.hipHeight).toFixed(3)} m this body steps over`,
      fix: "use an obstacle no higher than that",
    });
  const far: number = near + obstacle.depth;
  const heelBack: number = -prepareHumanFootOffset(body, lead, "heel")().z;
  const nearest: number = far + BEYOND * m.footLength + heelBack;
  const farthest: number =
    framed.local(feet[trail]).z +
    STRIDE *
      2 *
      Math.sqrt(
        Math.max(0, leg * leg - (LOW * m.hipHeight - m.ankleHeight) ** 2),
      );
  if (nearest > farthest)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "obstacle",
      value: obstacle.depth,
      reason: `an obstacle ${obstacle.depth.toFixed(3)} m deep is too deep to cross in one step`,
      fix: "use a shallower obstacle",
    });
  // Footprints: each foot from its start to beside the other beyond the
  // obstacle, on the floor it left or on the named landing surface.
  const rest: Record<AutoMovieHumanSide, number> = {
    left: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x,
    right: body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x,
  };
  const { height: ground, z: landing }: IStepOverLandingLanding =
    stepOverLanding(
      context,
      framed,
      rest,
      nearest,
      Math.min(
        farthest,
        Math.max(nearest, near + far - framed.local(feet[lead]).z),
      ),
    );
  const end: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: framed.point({
      x: rest.left,
      y: ground + m.ankleHeight,
      z: landing,
    }),
    right: framed.point({
      x: rest.right,
      y: ground + m.ankleHeight,
      z: landing,
    }),
  };
  function heading(side: AutoMovieHumanSide): number {
    return yaw + (side === "left" ? STAND_TOE_OUT : -STAND_TOE_OUT);
  }
  const rotations: Record<
    AutoMovieHumanSide,
    ReturnType<typeof HumanFootRotation>
  > = {
    left: HumanFootRotation(heading("left"), 0),
    right: HumanFootRotation(heading("right"), 0),
  };
  const pitched: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootRotation>
  > = {
    left: prepareHumanFootRotation(heading("left"), 0),
    right: prepareHumanFootRotation(heading("right"), 0),
  };
  const flat: IStepOverPathPlan["flat"] = {
    left: (ankle: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement => ({
      ankle,
      rotation: { ...rotations.left },
    }),
    right: (ankle: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement => ({
      ankle,
      rotation: { ...rotations.right },
    }),
  };
  const { duration, leading, trailing }: IStepOverPathClock = clock;
  const windows: Record<AutoMovieHumanSide, IWindow> =
    lead === "left"
      ? { left: leading, right: trailing }
      : { left: trailing, right: leading };

  const {
    top,
    heeled,
    landingRocker,
    surface,
    prepareSmooth,
    departure,
    summit,
    envelopes,
    path,
  }: IStepOverPathSwingSwing = stepOverPathSwing({
    body,
    obstacle,
    origin,
    framed,
    near,
    far,
    ground,
    lead,
    trail,
    feet,
    end,
    heading,
    pitched,
    flat,
  });
  const leadSwing: (u: number) => IAutoMovieMotionHumanFoot.IPlacement = path(
    lead,
    0,
  );
  const trailSwing: (u: number) => IAutoMovieMotionHumanFoot.IPlacement = path(
    trail,
    -STEP_OVER_PUSH,
  );
  const swings: Record<
    AutoMovieHumanSide,
    (u: number) => IAutoMovieMotionHumanFoot.IPlacement
  > =
    lead === "left"
      ? { left: leadSwing, right: trailSwing }
      : { left: trailSwing, right: leadSwing };
  // The trail foot rises on its ball as the pelvis leaves it during the
  // lead swing, the forefoot rocker of a stance foot the body passes over.
  const rising: IStepOverPathPlan["rising"] = prepareSmooth(
    windows[lead].start,
    windows[lead].start + RISE * (windows[lead].end - windows[lead].start),
  );
  function prepareFootAt(
    side: AutoMovieHumanSide,
  ): (t: number) => IOfFootAtResult {
    const { start, end: last }: IWindow = windows[side];
    const before: (t: number) => IAutoMovieMotionHumanFoot.IPlacement =
      side === trail
        ? (t: number): IAutoMovieMotionHumanFoot.IPlacement =>
            heeled[side](feet[side], -STEP_OVER_PUSH * rising(t))
        : (): IAutoMovieMotionHumanFoot.IPlacement => flat[side](feet[side]);
    const after: IAutoMovieMotionHumanFoot.IPlacement = flat[side](end[side]);
    const swing: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
      swings[side];
    return (t: number): IOfFootAtResult => {
      if (t < start) return { placement: before(t), planted: true };
      if (t >= last) return { placement: { ...after }, planted: true };
      return { placement: swing((t - start) / (last - start)), planted: false };
    };
  }
  const footAt: IStepOverPathPlan["footAt"] = {
    left: prepareFootAt("left"),
    right: prepareFootAt("right"),
  };
  function prepareNeeded(
    side: AutoMovieHumanSide,
    socket: IAutoMovieMotionHumanFoot.Socket,
  ): (point: IAutoMovieVector3) => number {
    if (side === trail)
      return (point: IAutoMovieVector3): number =>
        origin.y + surface[trail](framed.local(point).z);
    const envelope: (z: number) => number = envelopes[socket];
    return (point: IAutoMovieVector3): number =>
      origin.y + envelope(framed.local(point).z);
  }
  // Each foot's three sockets' readers, in the sockets' order: heel, ball, toe.
  const needed: IStepOverPathPlan["needed"] = {
    left: [
      prepareNeeded("left", "heel"),
      prepareNeeded("left", "ball"),
      prepareNeeded("left", "toe"),
    ],
    right: [
      prepareNeeded("right", "heel"),
      prepareNeeded("right", "ball"),
      prepareNeeded("right", "toe"),
    ],
  };
  function prepareAdvance(
    socket: IAutoMovieMotionHumanFoot.Socket,
  ): (ankle: IAutoMovieVector3, point: IAutoMovieVector3) => number {
    const finish: number = framed.local(
      prepareHumanFootPoint(body, trail, socket)()(flat[trail](end[trail])),
    ).z;
    return (ankle: IAutoMovieVector3, point: IAutoMovieVector3): number => {
      const z: number = framed.local(point).z;
      if (framed.local(ankle).z <= far || z < near || z > far) return Infinity;
      const fallen: number = Math.min(
        1,
        Math.max(0, 1 - (point.y - origin.y - ground) / (top[trail] - ground)),
      );
      return far + (finish - far) * fallen - z;
    };
  }
  const advance: IStepOverPathPlan["advance"] = [
    prepareAdvance("heel"),
    prepareAdvance("ball"),
    prepareAdvance("toe"),
  ];
  return {
    body,
    lead,
    trail,
    yaw,
    feet,
    rest,
    end,
    flat,
    duration,
    windows,
    heeled,
    landingRocker,
    prepareSmooth,
    rising,
    rocker: prepareRocker(),
    footAt,
    needed,
    advance,
  };

  function prepareRocker(): IStepOverPathPlan["rocker"] {
    const rise: (height: number) => number = prepareSmooth(departure, summit);
    const raised: number = Math.max(0, end[trail].y - departure);
    const release: (t: number) => number = prepareSmooth(
      (trailing.start + trailing.end) / 2,
      trailing.end,
    );
    return (height: number, t: number): number => rise(
      height - raised * release(t),
    );
  }
}

/**
 * How far beyond the far side the lead heel lands, as a share of the foot's
 * length (provisional, as `stepOver` states).
 */
const BEYOND: number = 0.1;

/**
 * The highest obstacle a standing step clears, as a share of the hip height
 * (provisional, as `stepOver` states).
 */
const HIGH: number = 0.55;

/**
 * A step's longest stride as a share of twice the leg's horizontal reach at a
 * hip lowered to `LOW` of its height (provisional).
 */
const STRIDE: number = 0.95;

/**
 * The hip's height over the stride's widest step, as a share of its standing
 * height (provisional).
 */
const LOW: number = 0.9;

/**
 * How far into the lead swing the trail heel has risen, as a share of the swing
 * (provisional).
 */
const RISE: number = 0.4;
