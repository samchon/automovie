import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../compose/internal/motionIntervalProgress";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { HumanSupportCarry } from "./HumanSupportCarry";
import { HumanSupportFrame } from "./HumanSupportFrame";
import { checkSupportTransferDock } from "./checkSupportTransferDock";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { prepareHumanFootSockets } from "../../posture/internal/humanFootSockets";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/humanFootPivot";

/*
 * Plan one staged, level boarding transfer. LA Metro asks passengers to wait
 * for a complete stop before boarding
 * (https://www.metro.net/riding/how-to-ride-metro-rail/). Stationary docking is
 * the default. The co-moving mode stages a scenic gangway whose platforms share
 * upright rigid motion through trailing touchdown. Both soles and the root ride
 * the deck after that touchdown. The dock check reads the entry and the trailing
 * touchdown (`checkSupportTransferDock`), within a planted foot's slip and a
 * held site's turn, on stationary prop frames or, in co-moving mode, relative
 * deck alignment at its centre and corners.
 *
 * The lead sole lands while the trail sole bears on the platform. The deck and
 * platform must be level within 2 mm. Provisional staging limits are a 0.13 m
 * projected gap, 0.45 hip heights of ankle travel and a 65 mm lift. Articulated
 * surfaces, unsampled track excursions and obstacles between the supports
 * require a broader law.
 * Parameter context: A standing entry and the declared prop readers on the film
 * clock.
 * Returns: One posture plan with four foot contact windows.
 * When the entry, surfaces, docking or short-step bounds
 * do not admit a transfer.
 */
export function supportTransfer(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer>,
    SupportTransferContext
  >,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params, offset: start } = context;
  supportTransfer.admit(params);
  const { feet } = entry;
  const end: number = params.duration;
  const yaw: number = entry.posture.yaw;
  const forward: IAutoMovieVector3 = humanFrameForward(yaw);
  const lift: number = 0.065;
  const lead: AutoMovieHumanSide = params.lead;
  const leadOff: number = 0.18;
  const leadOn: number = 0.44;
  const trailOff: number = 0.55;
  const trailOn: number = 0.82;

  const dockEnd: number = trailOn * end;
  const from: Surface = surface(
    context.prop(params.from.prop),
    params.from,
    "from",
    start,
    start + dockEnd,
  );
  const to: Surface = surface(
    context.prop(params.to.prop),
    params.to,
    "to",
    start,
    start + dockEnd,
  );
  const coMoving: boolean = params.docking === "co-moving";
  const touchdown: ReturnType<typeof checkSupportTransferDock> =
    checkSupportTransferDock(from, to, start, dockEnd, coMoving);
  if (Math.abs(from.origin.y - to.origin.y) > 0.002)
    refuse(
      "to",
      to.origin.y - from.origin.y,
      "The two surfaces are at different heights",
      "Dock the deck level with the platform",
    );
  const oldEdge: number = Math.max(...projection(from, forward));
  const newEdge: number = Math.min(...projection(to, forward));
  const gap: number = newEdge - oldEdge;
  if (gap < -0.002 || gap > 0.13)
    refuse(
      "to",
      gap,
      "The facing direction does not cross a clear short gap between the named surfaces",
      "Face the deck across a gap from 0 to 0.13 metres",
    );
  const inFrom: (position: IAutoMovieVector3) => boolean =
    prepareContains(from);
  const inTo: (position: IAutoMovieVector3) => boolean = prepareContains(to);
  const at: IAutoMovieVector3 = preparePoint(to)({
    x: params.landing?.x ?? 0,
    y: 0,
    z: params.landing?.z ?? 0,
  });

  const entryBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  // Translate the entry's stance to the landing station, keeping its width.
  const mean: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    feet.left.ankle,
    feet.right.ankle,
  )(0.5);
  // A foot's lowest sole at the entry and the placement it lands at, both
  // admitted against the platform and the deck.
  function land(
    side: AutoMovieHumanSide,
    part: "leftFoot" | "rightFoot",
    standing: IAutoMovieMotionHumanEntryState.IFoot,
  ): IStance {
    const support: IAutoMovieMotionHumanContactWindow.ISupport =
      HumanSupportFrame.contact(context, part);
    const sockets: IAutoMovieMotionHumanFoot.ISocket[] =
      prepareHumanFootSockets(body, side)(entryBones);
    const sole: IAutoMovieMotionHumanFoot.ISocket = sockets.reduce(
      (
        low: IAutoMovieMotionHumanFoot.ISocket,
        socket: IAutoMovieMotionHumanFoot.ISocket,
      ): IAutoMovieMotionHumanFoot.ISocket =>
        socket.point.y < low.point.y ? socket : low,
    );
    if (
      entry.base.kind !== "standing" ||
      !standing.planted ||
      support.kind !== "prop" ||
      support.subject !== params.from.prop ||
      Math.abs(sole.point.y - from.origin.y) > 0.006 ||
      sockets.some(
        (socket: IAutoMovieMotionHumanFoot.ISocket): boolean =>
          !inFrom(socket.point),
      )
    )
      refuse(
        "from",
        side,
        "The entry sole does not stand on the named platform",
        "Start with both feet planted inside the platform surface",
      );

    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      standing.ankle,
      mean,
    );
    const goal: IAutoMovieMotionHumanFoot.IPlacement =
      prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: "sole",
      })(
        AutoMovieEngineVector3.add(at, { ...d, y: 0 }),
        humanFootHeading(standing.rotation),
        0,
      );
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(goal.ankle, standing.ankle),
    );
    if (distance > 0.45 * body.measure.hipHeight)
      refuse(
        "landing",
        distance,
        "A sole would need more than the draft's short-step reach",
        "Bring the landing station closer to the entry stance",
      );
    const points: ReturnType<ReturnType<typeof prepareHumanFootPoint>>[] =
      HUMAN_FOOT_SOCKETS.map((socket) =>
        prepareHumanFootPoint(body, side, socket)(),
      );
    if (points.some((point): boolean => !inTo(point(goal))))
      refuse(
        "landing",
        side,
        "A landing sole extends past the named deck surface",
        "Move the station inward or use a wider deck surface",
      );
    return { anchor: sole, target: goal };
  }
  const leftStance: IStance = land("left", "leftFoot", feet.left);
  const rightStance: IStance = land("right", "rightFoot", feet.right);
  const stanceShift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    lead === "left"
      ? AutoMovieEngineVector3.subtract(feet.right.ankle, feet.left.ankle)
      : AutoMovieEngineVector3.subtract(feet.left.ankle, feet.right.ankle),
    0.3,
  );
  stanceShift.y = 0;
  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(leftStance.target.ankle, feet.left.ankle),
      AutoMovieEngineVector3.subtract(
        rightStance.target.ankle,
        feet.right.ankle,
      ),
    ),
    0.5,
  );
  const opening: (t: number) => number = prepareMotionIntervalProgress(
    0,
    leadOff,
  );
  const crossing: (t: number) => number = prepareMotionIntervalProgress(
    leadOff,
    trailOff,
  );
  const closing: (t: number) => number = prepareMotionIntervalProgress(
    trailOff,
    trailOn,
  );
  const sourceCarry: ReturnType<typeof HumanSupportCarry.prepareOf> =
    HumanSupportCarry.prepareOf(from.propFrame, from.frame);
  const deckCarry: ReturnType<typeof HumanSupportCarry.prepareOf> =
    HumanSupportCarry.prepareOf(to.propFrame, to.frame);
  // The deck's frame where the dock check left it (`checkSupportTransferDock`
  // reads it once there, or takes the frame of a deck proven at rest).
  const dockedCarry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry =
    HumanSupportCarry.prepareOf(
      touchdown.deck,
      to.frame,
    );
  const lowerPosture: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)();
  // Each foot's windows and what its swing reads of the entry and the landing.
  function prepareLeg(
    side: AutoMovieHumanSide,
    standing: IAutoMovieMotionHumanEntryState.IFoot,
    stance: IStance,
    lower: number,
    entryToes: number | undefined,
  ): ILeg {
    const off: number = side === lead ? leadOff : trailOff;
    const on: number = side === lead ? leadOn : trailOn;
    const rest: IAutoMovieVector3 = body.rest[lower]!;
    return {
      side,
      standing,
      off,
      on,
      liftTime: off * end,
      landTime: on * end,
      progress: prepareMotionIntervalProgress(off, on),
      target: stance.target,
      anchor: stance.anchor.socket,
      anchored: prepareHumanFootOffset(body, side, stance.anchor.socket),
      soled: prepareHumanFootOffset(body, side, "sole"),
      entryToes: entryToes ?? 0,
      knee: { ...rest, z: rest.z + 1 },
    };
  }
  const leftLeg: ILeg = prepareLeg(
    "left",
    feet.left,
    leftStance,
    AutoMovieEngineBoneIndex.leftLowerLeg,
    entry.posture.joints.leftToes?.[0],
  );
  const rightLeg: ILeg = prepareLeg(
    "right",
    feet.right,
    rightStance,
    AutoMovieEngineBoneIndex.rightLowerLeg,
    entry.posture.joints.rightToes?.[0],
  );
  function motion(
    t: number,
    frames?: typeof touchdown,
  ): IAutoMovieMotionHumanPosture {
    const ratio: number = frames === undefined ? t / end : trailOn;
    // Move from the old stance into split support, then finish over the deck.
    const moved: number = 0.5 * crossing(ratio) + 0.5 * closing(ratio);
    const lateral: number =
      opening(ratio) - 2 * crossing(ratio) + closing(ratio);
    const stagedRoot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        entry.posture.root,
        AutoMovieEngineVector3.scale(displacement, moved),
      ),
      AutoMovieEngineVector3.scale(stanceShift, lateral),
    );
    const film: number = start + t;
    const source: IAutoMovieMotionHumanSupportCarry.ICarry =
      sourceCarry(film, frames?.platform);
    const deck: IAutoMovieMotionHumanSupportCarry.ICarry =
      deckCarry(film, frames?.deck);
    const staged: IAutoMovieMotionHumanPosture = {
      ...entry.posture,
      root: stagedRoot,
    };
    const base: IAutoMovieMotionHumanPosture = coMoving
      ? HumanSupportCarry.posture(
          HumanSupportCarry.blend(source, deck, stagedRoot, closing(ratio)),
          staged,
        )
      : staged;
    const root: IAutoMovieVector3 = base.root;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...base.limbs,
    };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...entry.posture.joints,
    };
    const kneeAt: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: root, yaw: base.yaw });
    // A foot's goal between the entry and the landing, and its toes' flexion.
    function swing(leg: ILeg): { goal: IAutoMovieHumanLimbGoal; toes: number } {
      const s: number = leg.progress(ratio);
      const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        source.point(leg.standing.ankle),
        deck.point(leg.target.ankle),
      )(s);
      ankle.y += lift * 4 * s * (1 - s);
      const toes: number = leg.entryToes * (1 - s);
      const from: boolean = t < leg.liftTime;
      const planted: boolean = from || t >= leg.landTime;
      const goal: IAutoMovieHumanLimbGoal = {
        point: ankle,
        bend: kneeAt(leg.knee),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          AutoMovieEngineQuaternion.multiply(
            source.turn,
            leg.standing.rotation,
          ),
          AutoMovieEngineQuaternion.multiply(deck.turn, leg.target.rotation),
        )(s),
        ...(planted
          ? {
              planted,
              contact: (from ? leg.anchored : leg.soled)(toes),
            }
          : {}),
      };
      return { goal, toes };
    }
    const left: { goal: IAutoMovieHumanLimbGoal; toes: number } =
      swing(leftLeg);
    const right: { goal: IAutoMovieHumanLimbGoal; toes: number } =
      swing(rightLeg);
    limbs.leftLeg = left.goal;
    joints.leftToes = [left.toes, 0, 0];
    limbs.rightLeg = right.goal;
    joints.rightToes = [right.toes, 0, 0];
    // Keep both ankles in the reach envelope throughout the swing. A change
    // in bearing status must not change the pelvis height at that instant.
    const lowered: IAutoMovieMotionHumanPosture = lowerPosture({
      ...base,
      root,
      joints,
      limbs: {
        leftLeg: { ...limbs.leftLeg!, planted: true },
        rightLeg: { ...limbs.rightLeg!, planted: true },
      },
    });
    return { ...lowered, limbs };
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    plant("leftFoot", 0, leftLeg.off, params.from.prop),
    plant("leftFoot", leftLeg.on, 1, params.to.prop),
    plant("rightFoot", 0, rightLeg.off, params.from.prop),
    plant("rightFoot", rightLeg.on, 1, params.to.prop),
  ];
  const landed: IAutoMovieMotionHumanPosture = motion(dockEnd, touchdown);
  function copyFoot(goal: IAutoMovieHumanLimbGoal): IAutoMovieHumanLimbGoal {
    return {
      ...goal,
      point: { ...goal.point },
      bend: { ...goal.bend },
      rotation: { ...goal.rotation! },
      contact: { ...goal.contact! },
    };
  }
  return {
    end: end,
    base: { kind: "standing" },
    events: [
      { name: "leadToeOff", ratio: leadOff },
      { name: "leadContact", ratio: leadOn },
      { name: "trailToeOff", ratio: trailOff },
      { name: "trailContact", ratio: trailOn },
    ],
    contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.max(0, Math.min(end, t));
      if (held < dockEnd) return motion(held);
      const posture: IAutoMovieMotionHumanPosture = {
        ...landed,
        root: { ...landed.root },
        joints: {
          ...landed.joints,
          leftToes: [0, 0, 0],
          rightToes: [0, 0, 0],
        },
        limbs: {
          ...landed.limbs,
          leftLeg: copyFoot(landed.limbs.leftLeg!),
          rightLeg: copyFoot(landed.limbs.rightLeg!),
        },
      };
      if (held === dockEnd) return posture;
      return HumanSupportCarry.posture(dockedCarry(start + held), posture);
    },
  };
}

/*
 * Authoring admission before reading the two displayed support trajectories.
 */
export namespace supportTransfer {
  /*
   * Time and named endpoints of an authored two-step transfer.
   */
  export type IAdmission = Pick<
    IAutoMovieMotionHumanSupportTransfer,
    "duration" | "docking" | "from" | "to"
  >;

  /*
   * Require a bounded two-step interval between distinct props.
   */
  export function admit(params: IAdmission): void {
    if (params.duration < 1.2 || params.duration > 3)
      refuse(
        "seconds",
        params.duration,
        "Boarding needs one bounded two-step interval",
        "Use a duration from 1.2 to 3 seconds",
      );
    if (
      params.docking !== undefined &&
      params.docking !== "stationary" &&
      params.docking !== "co-moving"
    )
      refuse(
        "docking",
        params.docking,
        "Unknown docking mode",
        "Use stationary or co-moving docking",
      );
    if (params.from.prop === params.to.prop)
      refuse(
        "to",
        params.to,
        "Both surfaces are on the same prop",
        "Name a distinct deck prop",
      );
  }
}

/*
 * The alternatives of `SupportTransferContext`'s site.
 */
type SupportTransferContext = "body" | "entry" | "params" | "prop" | "offset";
/*
 * The alternatives of `SurfaceAxis`'s site.
 */
type SurfaceAxis = "from" | "to";

/*
 * A rigid, unarticulated rectangle and its evaluated dock frame.
 */
interface Surface {
  /*
   * The parameter naming this rectangle.
   */
  axis: SurfaceAxis;
  /*
   * The live prop reader.
   */
  frame(seconds: number): IAutoMovieRigidTransform;
  /*
   * The prop's baseline frame at the start.
   */
  propFrame: IAutoMovieRigidTransform;
  /*
   * Whether the prop is proven to stay at that frame through touchdown.
   */
  rests: boolean;
  /*
   * The surface's start origin in world metres.
   */
  origin: IAutoMovieVector3;
  /*
   * The surface's start orientation.
   */
  rotation: IAutoMovieRigidTransform["rotation"];
  /*
   * Half-width along the surface's X axis, metres.
   */
  x: number;
  /*
   * Half-depth along the surface's Z axis, metres.
   */
  z: number;
}
/*
 * The alternatives of `SurfaceAxis2`'s site.
 */
type SurfaceAxis2 = "from" | "to";

/*
 * Read a named level rectangle rigidly attached to its prop.
 */
function surface(
  reader: IAutoMovieMotionHumanPropReader,
  target: IAutoMovieMotionHumanSupportTransfer.ISurface,
  axis: SurfaceAxis2,
  start: number,
  through: number,
): Surface {
  const found: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (item: IAutoMovieAffordance): boolean => item.id === target.surface,
  );
  if (
    found === undefined ||
    found.kind !== "surface" ||
    found.rides !== undefined ||
    found.frame.scale.x !== 1 ||
    found.frame.scale.y !== 1 ||
    found.frame.scale.z !== 1 ||
    found.width === undefined ||
    found.depth === undefined ||
    found.width <= 0 ||
    found.depth <= 0
  )
    refuse(
      axis,
      target,
      "The named affordance is not a rigid rectangular surface",
      "Declare an unarticulated surface with positive width and depth",
    );
  const propFrame: IAutoMovieRigidTransform = reader.frame(start);
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      propFrame.rotation,
      found.frame.rotation,
    );
  return {
    axis,
    frame: (seconds: number): IAutoMovieRigidTransform => reader.frame(seconds),
    propFrame,
    rests: reader.restsThrough?.(through) ?? false,
    origin: AutoMovieEngineVector3.add(
      propFrame.position,
      AutoMovieEngineQuaternion.rotateVector(
        propFrame.rotation,
        found.frame.translation,
      ),
    ),
    rotation,
    x: found.width / 2,
    z: found.depth / 2,
  };
}

/*
 * Place a surface-local metre point in the dock's world frame.
 */
function preparePoint(
  s: Surface,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  return (local: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      s.origin,
      AutoMovieEngineQuaternion.rotateVector(s.rotation, local),
    );
}

/*
 * Project the rectangle's four corners onto the direction of crossing.
 */
function projection(s: Surface, direction: IAutoMovieVector3): number[] {
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint(s);
  return [-s.x, s.x].flatMap((x: number): number[] =>
    [-s.z, s.z].map((z: number): number =>
      AutoMovieEngineVector3.dot(place({ x, y: 0, z }), direction),
    ),
  );
}
/*
 * Check a sole point's horizontal membership in the rectangle.
 */
function prepareContains(
  s: Surface,
): (position: IAutoMovieVector3) => boolean {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    s.rotation,
  );
  return (position: IAutoMovieVector3): boolean => {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(position, s.origin),
    );
    return Math.abs(local.x) <= s.x + 1e-6 && Math.abs(local.z) <= s.z + 1e-6;
  };
}

/*
 * A foot's lowest sole at the entry and the placement it lands at.
 */
interface IStance {
  anchor: IAutoMovieMotionHumanFoot.ISocket;
  target: IAutoMovieMotionHumanFoot.IPlacement;
}

/*
 * One foot of the transfer: its side and entry stance, the windows its swing takes
 * between the stances, the reader of its progress, the placement it lands at,
 * the sole socket it starts on, its entry toe flexion and the lower leg's rest
 * point one metre ahead.
 */
interface ILeg {
  side: AutoMovieHumanSide;
  standing: IAutoMovieMotionHumanEntryState.IFoot;
  off: number;
  on: number;
  liftTime: number;
  landTime: number;
  progress: (t: number) => number;
  target: IAutoMovieMotionHumanFoot.IPlacement;
  anchor: IAutoMovieMotionHumanFoot.ISocket["socket"];
  anchored: ReturnType<typeof prepareHumanFootOffset>;
  soled: ReturnType<typeof prepareHumanFootOffset>;
  entryToes: number;
  knee: IAutoMovieVector3;
}

/*
 * Declare a fixed foot contact in its bearing prop's frame.
 */
function plant(
  part: "leftFoot" | "rightFoot",
  start: number,
  end: number,
  subject: string,
): IAutoMovieMotionHumanContactWindow {
  return {
    part,
    kind: "plant",
    start,
    end,
    support: { kind: "prop", subject },
  };
}

/*
 * Report the failed boarding premise in the action's existing refusal form.
 */
function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis,
    value,
    feasible: null,
    reason,
    fix,
  });
}
