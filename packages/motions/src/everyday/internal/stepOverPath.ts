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

import { STAND_TOE_OUT } from "../../internal/foot-support/STAND_TOE_OUT";
import {
  WALK_ROOT_REFERENCE_HIP,
} from "../../internal/locomotion/WALK_ROOT_REFERENCE_HIP";
import { prepareStandFeet } from "../../internal/foot-support/prepareStandFeet";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../../internal/foot-support/HumanFootRotation";
import type { IHumanFramePrepared } from "../../internal/stair-contact/IHumanFramePrepared";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { prepareHumanFootPoint } from "../../internal/dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootRotation } from "../../internal/foot-support/prepareHumanFootRotation";
import { prepareHumanFrame } from "../../posture/internal/prepareHumanFrame";
import type { HumanObstacle } from "./HumanObstacle";
import { stepOver } from "./stepOver";
import { stepOverLanding } from "./stepOverLanding";
import { stepOverPathSwing } from "./stepOverPathSwing";

/*
 * The footprints, timing and swings of a step over.
 * Parameter context: The action's context.
 * Returns: What the plan's pelvis and postures read: the body, the feet's
 * sides, the heading, the start, the footprints, the timing and the feet at a
 * second.
 * When the prop declares no edge or depth, or the
 * obstacle is too far, behind, too high or too deep to cross in one step.
 */
export function stepOverPath(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanActionParams["stepOver"]
  >,
  clock: stepOverPath.IClock,
  obstacle: HumanObstacle.IObstacle,
): stepOverPath.IPlan {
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
  const { height: ground, z: landing }: stepOverLanding.ILanding =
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
  const flat: stepOverPath.IPlan["flat"] = {
    left: (ankle: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement => ({
      ankle,
      rotation: { ...rotations.left },
    }),
    right: (ankle: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement => ({
      ankle,
      rotation: { ...rotations.right },
    }),
  };
  const { duration, leading, trailing }: stepOverPath.IClock = clock;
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
  }: stepOverPathSwing.ISwing = stepOverPathSwing({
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
    -stepOver.PUSH,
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
  const rising: stepOverPath.IPlan["rising"] = prepareSmooth(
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
            heeled[side](feet[side], -stepOver.PUSH * rising(t))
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
  const footAt: stepOverPath.IPlan["footAt"] = {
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
  const needed: stepOverPath.IPlan["needed"] = {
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
  const advance: stepOverPath.IPlan["advance"] = [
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

  function prepareRocker(): stepOverPath.IPlan["rocker"] {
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

/*
 * A step over's footprints, timing and swings (`stepOver`): the obstacle's
 * checks, where each foot starts and lands, the swings' windows, and each
 * swing's shortest path over what its sole must clear, the taut string over the
 * obstacle (`AutoMovieMotionHumanClearance`).
 */
export namespace stepOverPath {
  /** The action's end and both swings on its clock. */
  export interface IClock {
    duration: number;
    leading: IWindow;
    trailing: IWindow;
  }

  /** The two stock swing windows at the body's size and the chosen tempo. */
  export function measure(hipHeight: number, tempo: number = 1): IClock {
    const duration: number = 2.4 * Math.sqrt(hipHeight / WALK_ROOT_REFERENCE_HIP) * tempo;
    return {
      duration,
      leading: { start: WINDOWS[0] * duration, end: WINDOWS[1] * duration },
      trailing: { start: WINDOWS[2] * duration, end: WINDOWS[3] * duration },
    };
  }

  /*
   * The fixed footprint geometry and random-access readers of one crossing.
   */
  export interface IPlan {
    /*
     * The performer and its unchanged geometry.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The two feet in crossing order.
     */
    lead: AutoMovieHumanSide;

    /*
     * The foot that follows the lead.
     */
    trail: AutoMovieHumanSide;

    /*
     * The fixed heading, degrees.
     */
    yaw: number;

    /*
     * Starting ankles, world metres.
     */
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * Each foot's fixed rest lateral coordinate, metres.
     */
    rest: Record<AutoMovieHumanSide, number>;

    /*
     * Ending ankles, world metres.
     */
    end: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * Each foot flat at the given actual ankle, world metres.
     */
    flat: Record<
      AutoMovieHumanSide,
      (ankle: IAutoMovieVector3) => IAutoMovieMotionHumanFoot.IPlacement
    >;

    /*
     * Total action seconds.
     */
    duration: number;

    /*
     * Toe-off and contact action seconds.
     */
    windows: Record<AutoMovieHumanSide, IWindow>;

    /*
     * Each foot pitched in degrees about its actual flat MTP contact.
     */
    heeled: Record<
      AutoMovieHumanSide,
      (
        ankle: IAutoMovieVector3,
        pitch: number,
      ) => IAutoMovieMotionHumanFoot.IPlacement
    >;

    /** The trailing heel's pitch about the displayed ball of a flat foot. */
    landingRocker: (
      ankle: IAutoMovieVector3,
      pitch: number,
      rotation?: IAutoMovieMotionHumanFoot.IPlacement["rotation"],
    ) => IAutoMovieMotionHumanFoot.IPlacement;

    /*
     * The same bounded minimum-jerk share over a scalar interval.
     */
    prepareSmooth: (a: number, b: number) => (x: number) => number;

    /*
     * The trail heel's rise share at an action second.
     */
    rising: (t: number) => number;

    /*
     * The lead foot's rocker share at the trail ankle's height and time.
     */
    rocker: (ankleHeight: number, t: number) => number;

    /*
     * Each foot's actual placement and bearing state at an action second.
     */
    footAt: Record<AutoMovieHumanSide, (t: number) => IOfFootAtResult>;

    /*
     * Required world height at a fitted socket of a foot, including the
     * approach and landing ramps for the lead foot.
     */
    needed: Record<
      AutoMovieHumanSide,
      readonly [
        (point: IAutoMovieVector3) => number,
        (point: IAutoMovieVector3) => number,
        (point: IAutoMovieVector3) => number,
      ]
    >;

    /*
     * Forward correction on a trail socket's landing ramp past the far face,
     * infinity elsewhere. One per socket, in the sockets' order: heel, ball,
     * toe.
     */
    advance: readonly [
      (ankle: IAutoMovieVector3, point: IAutoMovieVector3) => number,
      (ankle: IAutoMovieVector3, point: IAutoMovieVector3) => number,
      (ankle: IAutoMovieVector3, point: IAutoMovieVector3) => number,
    ];
  }
}

/*
 * A swing's interval on the action's clock: the foot leaves at `start` and
 * lands at `end`.
 */
interface IWindow {
  start: number;
  end: number;
}

/*
 * The swings' windows as shares of the action: the lead from 8 % to 42 %, the
 * trail from 50 % to 82 % (provisional, as `stepOver` states).
 */
const WINDOWS: readonly [number, number, number, number] = [
  0.08, 0.42, 0.5, 0.82,
];

/*
 * How far beyond the far side the lead heel lands, as a share of the foot's
 * length (provisional, as `stepOver` states).
 */
const BEYOND: number = 0.1;

/*
 * The highest obstacle a standing step clears, as a share of the hip height
 * (provisional, as `stepOver` states).
 */
const HIGH: number = 0.55;

/*
 * A step's longest stride as a share of twice the leg's horizontal reach at a
 * hip lowered to `LOW` of its height (provisional).
 */
const STRIDE: number = 0.95;

/*
 * The hip's height over the stride's widest step, as a share of its standing
 * height (provisional).
 */
const LOW: number = 0.9;

/*
 * How far into the lead swing the trail heel has risen, as a share of the swing
 * (provisional).
 */
const RISE: number = 0.4;

/*
 * The record of `IOfFootAtResult`'s site.
 */
type IOfFootAtResult = {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  planted: boolean;
};
