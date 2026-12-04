import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLegTrack } from "../../internal/prepared-tracks/prepareHumanLegTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedVector } from "../../internal/prepared-track-sampling/prepareReadPreparedVector";
import { HUMAN_FOOT_SOCKETS } from "../../internal/foot-support/HUMAN_FOOT_SOCKETS";
import { humanFootHeading } from "../../internal/foot-support/humanFootHeading";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import { prepareHumanFootPivotPlacement } from "../../internal/foot-support/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../internal/dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { prepareLowerHumanPosture } from "../../internal/body-kinematics/prepareLowerHumanPosture";
import { AutoMovieMotionHumanBase } from "../AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../AutoMovieMotionHumanPhases";
import { checkSupportTransferDock } from "../../internal/foot-support/checkSupportTransferDock";

/**
 * Prepare two short steps while the named support rectangles are docked.
 *
 * Drake's FixedOffsetFrame (BSD-3-Clause) composes a live parent pose with a
 * constant material offset (`X_WF = X_WP * X_PF`). A dock plant uses that relation.
 * At trailing touchdown the root's current world pose is expressed in the
 * destination carrier, so the reference change preserves the boundary pose.
 *
 * Keep the original dock's 65 mm swing and four contact instants. The
 * departure and arrival rectangles must admit the whole sole within the
 * short-step distance. The root keys share the source frame until the last
 * sole lands, and the last key is expressed in the deck's frame for settling.
 *
 * @param context The standing entry and the two named surface readers.
 * @param params The two-step dock and its authored cue names.
 * @returns The transfer's fixed phases and prepared base.
 * @throws {AutoMovieMotionHumanRefusal} For an inadmissible dock or stance.
 * @see https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/tree/fixed_offset_frame.h
 */
export function prepareStepDock<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  params: IAutoMovieMotionHumanStep.IDock<Instant>,
): IAutoMovieMotionHumanStep.IPreparedDock<Instant> {
  const { body, entry, offset }: typeof context = context;
  prepareStepDock.admit(params);
  const { cues }: IAutoMovieMotionHumanStep.IDock<Instant> = params;
  const end: number = params.duration;
  const leadOff: number = 0.18 * end;
  const leadOn: number = 0.44 * end;
  const trailOff: number = 0.55 * end;
  const trailOn: number = 0.82 * end;
  const through: number = offset + trailOn;
  const from: Surface = surface(
    context.prop(params.from.prop),
    params.from,
    "from",
    offset,
    through,
  );
  const to: Surface = surface(
    context.prop(params.to.prop),
    params.to,
    "to",
    offset,
    through,
  );
  const touchdown: ReturnType<typeof checkSupportTransferDock> =
    checkSupportTransferDock(
      from,
      to,
      offset,
      trailOn,
      params.docking === "co-moving",
    );
  if (Math.abs(from.origin.y - to.origin.y) > 0.002)
    refuse(
      "to",
      to.origin.y - from.origin.y,
      "The two surfaces are at different heights",
      "Dock the deck level with the platform",
    );
  const forward: IAutoMovieVector3 = humanFrameForward(entry.posture.yaw);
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
  const inFrom: (position: IAutoMovieVector3) => boolean = prepareContains(
    from,
  );
  const inTo: (position: IAutoMovieVector3) => boolean = prepareContains(to);
  const at: IAutoMovieVector3 = preparePoint(to)({
    x: params.landing?.x ?? 0,
    y: 0,
    z: params.landing?.z ?? 0,
  });
  const entryBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  const mean: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    entry.feet.left.ankle, entry.feet.right.ankle,
  )(0.5);

  /** Admit the whole sole at both ends of its swing. */
  function land(side: AutoMovieHumanSide): IAutoMovieMotionHumanFoot.IPlacement {
    const part: "leftFoot" | "rightFoot" = `${side}Foot`;
    const standing: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      entry.supports.find((contact) => contact.part === part);
    const sockets: IAutoMovieMotionHumanFoot.ISocket[] =
      prepareHumanFootSockets(body, side)(entryBones);
    const low: number = Math.min(...sockets.map(({ point }) => point.y));
    if (
      entry.base.kind !== "standing" ||
      !standing.planted ||
      support?.kind !== "plant" ||
      support.support.kind !== "prop" ||
      support.support.subject !== params.from.prop ||
      Math.abs(low - from.origin.y) > 0.006 ||
      sockets.some(({ point }) => !inFrom(point))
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
    const distance: number = AutoMovieEngineVector3.distance(
      goal.ankle,
      standing.ankle,
    );
    if (distance > 0.45 * body.measure.hipHeight)
      refuse(
        "landing",
        distance,
        "A sole would need more than the draft's short-step reach",
        "Bring the landing station closer to the entry stance",
      );
    if (
      HUMAN_FOOT_SOCKETS.some(
        (socket): boolean => !inTo(prepareHumanFootPoint(body, side, socket)()(goal)),
      )
    )
      refuse(
        "landing",
        side,
        "A landing sole extends past the named deck surface",
        "Move the station inward or use a wider deck surface",
      );
    return goal;
  }

  const phases: IAutoMovieMotionHumanPhases<Instant | "start" | "shift" | "end"> =
    AutoMovieMotionHumanPhases.sequence<"shift" | Instant>(context, {
      phases: [
        { name: "shift", length: { type: "at", time: leadOff }, event: false },
        { name: cues.leadToeOff, length: { type: "at", time: leadOn } },
        { name: cues.leadContact, length: { type: "at", time: trailOff } },
        { name: cues.trailToeOff, length: { type: "at", time: trailOn } },
        { name: cues.trailContact, length: { type: "at", time: end } },
      ],
    });
  const leftGoal: IAutoMovieMotionHumanFoot.IPlacement = land("left");
  const rightGoal: IAutoMovieMotionHumanFoot.IPlacement = land("right");
  const leadMiddle: number = (leadOff + leadOn) / 2;
  const trailMiddle: number = (trailOff + trailOn) / 2;
  // Read each carrier at the authored keys once. The endpoint check has already
  // supplied the two frames needed to change the root's reference at touchdown.
  const keys: readonly IDockKey[] = [
    { time: 0, platform: from.propFrame, deck: to.propFrame },
    ...[leadOff, leadMiddle, leadOn, trailOff, trailMiddle].map(
      (time: number): IDockKey => ({
        time,
        platform: from.rests ? from.propFrame : from.frame(offset + time),
        deck: to.rests ? to.propFrame : to.frame(offset + time),
      }),
    ),
    { time: trailOn, ...touchdown },
  ];
  const startLocal: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(from.propFrame);
  const endLocal: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(to.propFrame);
  const swingLift: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    to.localRotation,
    { x: 0, y: 0.065, z: 0 },
  );
  const left: IPreparedDockLeg = leg("left", leftGoal);
  const right: IPreparedDockLeg = leg("right", rightGoal);
  const entered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const { posture }: IAutoMovieMotionHumanEntryState = entry;
  const root: IAutoMovieRigidTransform =
    entry.pose.root === null
      ? { position: posture.root, rotation: humanPostureHeading(posture) }
      : {
          position: entry.pose.root.translation,
          rotation: entry.pose.root.rotation,
        };
  const rootLocal: IAutoMovieRigidTransform = startLocal(root);
  const supportSide: AutoMovieHumanSide = params.lead === "left"
    ? "right"
    : "left";
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(entry.feet[supportSide].ankle, mean),
    0.6,
  );
  shift.y = 0;
  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.prepareLerp(leftGoal.ankle, rightGoal.ankle)(0.5),
    mean,
  );
  const opening: (time: number) => number = phases.ratio(
    "start",
    cues.leadToeOff,
  );
  const crossing: (time: number) => number = phases.ratio(
    cues.leadToeOff,
    cues.trailToeOff,
  );
  const closing: (time: number) => number = phases.ratio(
    cues.trailToeOff,
    cues.trailContact,
  );
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  const toStartPoint: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(from.propFrame);
  // Keep exact entry height. Fit the remaining root keys to the prepared
  // ankle path, including swing apexes where the pelvis has to clear the step.
  const positions: AutoMovieEngineMotionKeyCurve.IVectorKey[] = keys.map(
    (
      { time, platform, deck }: IDockKey,
      index: number,
    ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
      if (index === 0) return { time, type: "stop", value: rootLocal.position };
      const across: number = crossing(time);
      const close: number = closing(time);
      const nominal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          root.position,
          AutoMovieEngineVector3.scale(displacement, 0.5 * (across + close)),
        ),
        AutoMovieEngineVector3.scale(shift, opening(time) - 2 * across + close),
      );
      const carried: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(platform)({
        position: toStartPoint(nominal),
        rotation: rootLocal.rotation,
      });
      const point: IAutoMovieVector3 = lower({
        ...posture,
        ...humanPostureHeadingAngles(carried.rotation),
        root: carried.position,
        limbs: {
          leftLeg: {
            point: left.ankle(time, platform, deck),
            bend: carried.position,
            planted: true,
          },
          rightLeg: {
            point: right.ankle(time, platform, deck),
            bend: carried.position,
            planted: true,
          },
        },
      }).root;
      return {
        time,
        type: time === trailOn ? "stop" : "pass",
        value: AutoMovieEngineRigidTransform.prepareLocalPoint(platform)(point),
      };
    },
  );
  // Convert the final source-local key into the destination at the same film
  // instant so the change of frame makes no displacement at the boundary.
  const arrived: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(touchdown.deck)(
      AutoMovieEngineRigidTransform.prepareCompose(touchdown.platform)({
        position: positions[positions.length - 1]!.value,
        rotation: rootLocal.rotation,
      }),
    );
  return {
    phases,
    base: prepareHumanPart({
      ...entered,
      inputs: [
        { name: FROM_INPUT, target: { type: "root", entity: params.from.prop } },
        { name: TO_INPUT, target: { type: "root", entity: params.to.prop } },
      ],
      tracks: [
        ...entered.tracks.filter(({ type }) => type !== "root"),
        prepareHumanRootTrack({
          start: 0,
          end: trailOn,
          input: FROM_INPUT,
          position: positions,
          rotation: [{ time: 0, type: "stop", value: rootLocal.rotation }],
        }),
        prepareHumanRootTrack({
          start: trailOn,
          end,
          input: TO_INPUT,
          position: [{ time: trailOn, type: "stop", value: arrived.position }],
          rotation: [{ time: trailOn, type: "stop", value: arrived.rotation }],
        }),
        ...left.tracks,
        ...right.tracks,
      ],
      contacts: [
        ...entered.contacts.filter(({ part }) => part !== "leftFoot" && part !== "rightFoot"),
        ...left.contacts,
        ...right.contacts,
      ],
      ends: { kind: "standing" },
    }),
  };

  /** Key the swing in the deck prop and hold each plant in its own prop. */
  function leg(
    side: AutoMovieHumanSide,
    goal: IAutoMovieMotionHumanFoot.IPlacement,
  ): IPreparedDockLeg {
    const leading: boolean = side === params.lead;
    const off: number = leading ? leadOff : trailOff;
    const middle: number = leading ? leadMiddle : trailMiddle;
    const on: number = leading ? leadOn : trailOn;
    const lift: IDockKey = keys[leading ? 1 : 4]!;
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    const anchored: IAutoMovieRigidTransform = startLocal({
      position: foot.ankle,
      rotation: foot.rotation,
    });
    const launch: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareRelative(lift.deck)(
        AutoMovieEngineRigidTransform.prepareCompose(lift.platform)(anchored),
      );
    const landing: IAutoMovieRigidTransform = endLocal({
      position: goal.ankle,
      rotation: goal.rotation,
    });
    const apex: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.prepareLerp(launch.position, landing.position)(0.5),
      swingLift,
    );
    const swing: IAutoMovieMotionHumanPreparedLimb = prepareHumanLegTrack(context, {
      side,
      start: off,
      end,
      input: TO_INPUT,
      keys: [
        {
          type: "stop",
          time: off,
          ankle: launch.position,
          rotation: launch.rotation,
        },
        {
          type: "pass",
          time: middle,
          ankle: apex,
          rotation: AutoMovieEngineQuaternion.prepareSlerp(
            launch.rotation,
            landing.rotation,
          )(0.5),
        },
        {
          type: "stop",
          time: on,
          ankle: landing.position,
          rotation: landing.rotation,
        },
      ],
    });
    const ankle: (time: number) => IAutoMovieVector3 = prepareReadPreparedVector(
      swing.position,
    );
    const part: "leftFoot" | "rightFoot" = `${side}Foot`;
    const toe: readonly [number, number, number] | undefined =
      entry.posture.joints[`${side}Toes`];
    const entryContact: IAutoMovieMotionHumanEntryState.ISupport =
      entry.supports.find((contact) => contact.part === part)!;
    return {
      tracks: [
        prepareHumanLegTrack(context, {
          side,
          start: 0,
          end: off,
          input: FROM_INPUT,
          keys: [
            {
              type: "stop",
              time: 0,
              ankle: anchored.position,
              rotation: anchored.rotation,
            },
          ],
        }),
        swing,
        prepareHumanJointTrack({
          bone: `${side}Toes`,
          start: off,
          end,
          blend: "replace",
          angles: [
            {
              type: "stop",
              time: off,
              value: { x: toe?.[0] ?? 0, y: toe?.[1] ?? 0, z: toe?.[2] ?? 0 },
            },
            { type: "stop", time: on, value: { x: 0, y: 0, z: 0 } },
          ],
        }),
      ],
      contacts: [
        { ...entryContact, start: 0, end: off / end },
        {
          part,
          kind: "plant",
          start: on / end,
          end: 1,
          support: { kind: "prop", subject: params.to.prop },
        },
      ],
      ankle: (time, platform, deck) =>
        time < off
          ? AutoMovieEngineRigidTransform.preparePoint(platform)(
              anchored.position,
            )
          : AutoMovieEngineRigidTransform.preparePoint(deck)(ankle(time)),
    };
  }
}

/** One preparation key with the two displayed carrier frames. */
interface IDockKey {
  time: number;
  platform: IAutoMovieRigidTransform;
  deck: IAutoMovieRigidTransform;
}

/** The prepared stance, swing and ankle reader used to lower the root keys. */
interface IPreparedDockLeg {
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[];
  contacts: readonly IAutoMovieMotionHumanPreparedContact[];
  ankle(
    time: number,
    platform: IAutoMovieRigidTransform,
    deck: IAutoMovieRigidTransform,
  ): IAutoMovieVector3;
}

const FROM_INPUT: string = "dock.from";
const TO_INPUT: string = "dock.to";

/*
 * Authoring admission before reading the two displayed support trajectories.
 */
export namespace prepareStepDock {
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
   * The rectangle's fixed orientation in its prop.
   */
  localRotation: IAutoMovieQuaternion;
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
 * Read a named level rectangle rigidly attached to its prop.
 */
function surface(
  reader: IAutoMovieMotionHumanPropReader,
  target: IAutoMovieMotionHumanSupportTransfer.ISurface,
  axis: SurfaceAxis,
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
    localRotation: found.frame.rotation,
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
