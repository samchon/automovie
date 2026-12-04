import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineEnvelope,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_STEP } from "../../internal/grasp/HUMAN_GRIP_CANDIDATES_STEP";
import type { IHumanTraceLimits } from "../../internal/trace-placement/IHumanTraceLimits";
import { humanTraceLimits } from "../../internal/trace-placement/humanTraceLimits";
import { HUMAN_PATH_FINEST } from "../../internal/action-preparation/HUMAN_PATH_FINEST";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../../internal/prepared-track-sampling/prepareLayPreparedLimb";
import {
  prepareWritePreparedJoint,
} from "../../internal/prepared-track-sampling/prepareWritePreparedJoint";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import {
  prepareHumanHandAlignment,
} from "../../internal/hand-kinematics/prepareHumanHandAlignment";
import { prepareHumanHandSurface } from "../../internal/hand-kinematics/prepareHumanHandSurface";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import type { AutoMovieMotionHumanTrace } from "../AutoMovieMotionHumanTrace";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

/** Bind the screen, finger posture and a wrist turn that displays contact. */
export function prepareHumanTraceSwipe(
  context: IAutoMovieMotionHumanActionContext,
  props: ISwipe,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const { side, start, end, duration }: ISwipe = props;
  const hand: `${AutoMovieHumanSide}Hand` = `${side}Hand`;
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  if (
    body.chains[limb] === undefined ||
    entry.holds[side] !== undefined ||
    entry.supports.some((support): boolean => support.part === hand)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "side",
      value: side,
      reason: "the swipe needs a free hand with a prepared arm chain",
      fix: "free the hand or choose the other side",
    });

  const screen: IScreen = prepareScreen(context, props);
  const kinetics: IHumanTraceLimits = humanTraceLimits(context);
  // The stop-to-stop key curve is the Flash-Hogan quintic. Its unit peak
  // speed is 15/8 and its unit peak absolute acceleration is 10/sqrt(3).
  const minimum: number = Math.max(
    ((15 / 8) * screen.distance) / kinetics.limit.velocity,
    Math.sqrt(
      ((10 / Math.sqrt(3)) * screen.distance) / kinetics.limit.acceleration,
    ),
  );
  if (start < 0 || end > duration || !(end - start >= minimum))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end - start,
      feasible: { kind: "range", minimum, maximum: null, unit: "s" },
      reason: "the swipe needs a window within the action that meets both trace rate limits",
      fix: "lengthen the contact window or shorten the swipe",
    });
  if (
    props.travel !== undefined &&
    !(0 <= props.travel[0] &&
      props.travel[0] < start &&
      end < props.travel[1] &&
      props.travel[1] <= duration)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "travel",
      value: props.travel,
      reason: "the approach and withdrawal must strictly surround contact within the action",
      fix: "give one instant before contact and one after it",
    });

  const digits: IAutoMovieJointPose[] = Object.entries(
    HumanHandShape(side, "flat"),
  ).map(
    ([bone, angles]): IAutoMovieJointPose =>
      body.projection.values(bone as AutoMovieHumanoidBone, ...angles!),
  );
  const pad: ReturnType<typeof HumanHand.prepareFrameRead> =
    HumanHand.prepareFrameRead(body, side, "indexPad", "flat");
  // Measure the visible pad using the same projected angles written below.
  const readPad: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    pad.requiredBones(),
  );
  const posed: IAutoMovieResolvedBones = readPad({
    skeleton: body.skeleton.id,
    root: null,
    joints: digits,
  });
  const wrist: IAutoMovieResolvedBone = posed[AutoMovieEngineBoneIndex[hand]]!;
  const surface: IAutoMovieMotionHumanHand.IFrame = pad.read(posed);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    wrist.worldRotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(surface.point, wrist.worldPosition),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    surface.normal,
  );
  const { arm, fingers } = prepareSwipeTracks(context, props, screen, {
    pad,
    digits,
    offset,
    normal,
    readPad,
  });
  return prepareHumanPart({
    tracks: [arm, ...fingers],
    contacts: [
      {
        kind: "bear",
        part: hand,
        region: side === "left" ? "indexPadLeft" : "indexPadRight",
        support: { kind: "prop", subject: props.screen.entity },
        load: 0,
        start: start / duration,
        end: end / duration,
      },
    ],
    defaults: kinetics.uses,
  });
}

/**
 * Fit one in-plane wrist turn for the entire sweep. A key fit can return a
 * swivel after projecting an unattainable wrist turn, so read the same
 * clamped arm and distal pad that playback uses before publishing contact.
 */
function prepareSwipeTracks(
  context: IAutoMovieMotionHumanActionContext,
  props: ISwipe,
  screen: IScreen,
  { pad, digits, offset, normal, readPad }: IPad,
): ISwipeTracks {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const { side, start, end }: ISwipe = props;
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  const forearm: AutoMovieHumanoidBone = `${side}LowerArm`;
  const elbow: number = AutoMovieEngineBoneIndex[forearm];
  const readElbow: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    [forearm],
  );
  const beneath: ReturnType<typeof prepareHumanBeneath> =
    prepareHumanBeneath(
      context,
      props.travel === undefined ? undefined : props.duration,
    );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const flat: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of digits)
    flat[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const at: (share: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(screen.first, screen.last);
  const smooth: (share: number) => number =
    AutoMovieEngineEnvelope.prepareSmoother();
  // Read the fitted endpoints first, then the interior quarters. The posture
  // beneath each read is independent of the candidate wrist turn.
  const reads: readonly ISwipeRead[] = [0, 1, 0.25, 0.5, 0.75].map(
    (share: number): ISwipeRead => {
      const time: number = share === 1 ? end : start + share * (end - start);
      return { time, posture: beneath(time), target: at(smooth(share)) };
    },
  );
  const settled: IAutoMoviePose | undefined = context.beneath?.length
    ? undefined
    : entry.pose.root === null
      ? assemble(reads[0]!.posture).pose
      : entry.pose;
  const settledElbow: IAutoMovieVector3 | undefined =
    settled === undefined
      ? undefined
      : readElbow(settled)[elbow]!.worldPosition;
  const endpoints: readonly ISwipeKey[] = reads.slice(0, 2).map(
    (read: ISwipeRead): ISwipeKey => {
      const pose: IAutoMoviePose = settled ?? assemble(read.posture).pose;
      return {
        ...read,
        pose,
        bend: settledElbow ?? readElbow(pose)[elbow]!.worldPosition,
      };
    },
  );
  const wrist: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const rests: readonly ISwipeRest[] = (props.travel ?? []).map((time): ISwipeRest => {
    const posture: IAutoMovieMotionHumanPosture = beneath(time);
    const pose: IAutoMoviePose = settled ?? assemble(posture).pose;
    const bones: IAutoMovieResolvedBones = readPad(pose);
    const hand: IAutoMovieResolvedBone = bones[wrist]!;
    const depth: number = glassDepth(bones);
    if (depth > AutoMovieEngineFilmTolerance.RIGID)
      throw glassSide({ time, depth });
    return {
      posture,
      key: {
        type: "stop",
        time,
        pose,
        goal: {
          point: hand.worldPosition,
          rotation: hand.worldRotation,
          bend: settledElbow ?? readElbow(pose)[elbow]!.worldPosition,
        },
      },
    };
  });
  const approach: ISwipeRest | undefined = rests[0];
  const withdrawn: ISwipeRest | undefined = rests[1];
  const from: number = approach?.key.time ?? start;
  const to: number = withdrawn?.key.time ?? end;
  const fingers: readonly IAutoMovieMotionHumanPreparedJoint[] = digits.map(
    ({ bone }): IAutoMovieMotionHumanPreparedJoint => {
      const [x, y, z] = flat[bone]!;
      const value: IAutoMovieVector3 = { x, y, z };
      const angles: Parameters<typeof prepareHumanJointTrack>[0]["angles"] =
        approach === undefined || withdrawn === undefined
          ? [{ type: "stop", time: start, value }]
          : [
              restAngles(approach),
              { type: "stop", time: start, value },
              { type: "stop", time: end, value },
              restAngles(withdrawn),
            ];
      return prepareHumanJointTrack({
        bone,
        start: from,
        end: to,
        blend: "replace",
        angles,
      });

      function restAngles({ key, posture }: ISwipeRest): (typeof angles)[number] {
        const [x, y, z] = posture.joints[bone] ?? [0, 0, 0];
        return { type: "stop", time: key.time, value: { x, y, z } };
      }
    },
  );
  const writeFingers: readonly ReturnType<typeof prepareWritePreparedJoint>[] =
    approach === undefined
      ? []
      : fingers.map((track) => prepareWritePreparedJoint(body, track));
  let freePostures: Map<number, IAutoMovieMotionHumanPosture> | undefined;
  const preferred: IAutoMovieQuaternion = prepareHumanHandAlignment({
    normal,
    forward: offset,
  })({ normal: screen.inward, forward: screen.forward });
  const roll: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(normal);
  let rejected: AutoMovieMotionHumanRefusal | undefined;
  let travelled: ISwipeCrossing | undefined;
  let fitted: boolean = false;
  for (const turn of SWIPE_TURNS) {
    const rotation: IAutoMovieQuaternion =
      turn === 0
        ? preferred
        : AutoMovieEngineQuaternion.multiply(preferred, roll(turn));
    const place: ReturnType<typeof prepareHumanHandSurface> =
      prepareHumanHandSurface(offset, rotation);
    const keys: readonly IHumanLimbKey[] = endpoints.map(
      ({ time, target, pose, bend }: ISwipeKey): IHumanLimbKey => ({
        type: "stop",
        time,
        pose,
        goal: {
          ...place(target),
          bend,
          reach: "exact",
          freedom: { type: "fixed" },
        },
      }),
    );
    let arm: IAutoMovieMotionHumanPreparedLimb;
    try {
      arm = prepareHumanLimbTrack({
        body,
        limb,
        start: from,
        end: to,
        keys:
          approach === undefined || withdrawn === undefined
            ? keys
            : [approach.key, ...keys, withdrawn.key],
        command: "AutoMovieMotionHumanTrace.swipe",
        ...(context.work === undefined ? {} : { work: context.work }),
      });
    } catch (error: unknown) {
      if (
        !(error instanceof AutoMovieMotionHumanRefusal) ||
        error.kind !== "reach"
      )
        throw error;
      rejected ??= error;
      continue;
    }
    fitted = true;
    const lay: ReturnType<typeof prepareLayPreparedLimb> =
      prepareLayPreparedLimb(body, arm);
    const seated: boolean = reads.every(
      ({ time, posture, target }: ISwipeRead): boolean => {
        const laid: IAutoMovieMotionHumanPosture = lay(time, [], posture);
        const shown: IAutoMoviePose = assemble({
          ...laid,
          joints: { ...laid.joints, ...flat },
        }).pose;
        const actual: IAutoMovieMotionHumanHand.IFrame = pad.read(readPad(shown));
        const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          actual.point,
          target,
        );
        return (
          AutoMovieEngineVector3.length(error) <=
            AutoMovieEngineFilmTolerance.SITE &&
          AutoMovieEngineVector3.dot(error, screen.inward) <=
            AutoMovieEngineFilmTolerance.RIGID &&
          AutoMovieEngineVector3.dot(actual.normal, screen.inward) >=
            SWIPE_FACING
        );
      },
    );
    if (!seated) continue;
    if (approach !== undefined && withdrawn !== undefined) {
      const entering: ISwipeCrossing | undefined = crossedGlass(
        lay,
        from,
        start,
      );
      const leaving: ISwipeCrossing | undefined = crossedGlass(lay, end, to);
      if (entering === undefined && leaving === undefined) return { arm, fingers };
      if (
        (entering !== undefined && entering.lift === undefined) ||
        (leaving !== undefined && leaving.lift === undefined)
      ) {
        recordCrossing(entering ?? leaving);
        continue;
      }
      // Move the wrist chord away from the rotating pad's measured intrusion.
      // Its turn, swivel and zero stop velocities stay as fitted at the keys.
      const position: IAutoMovieMotionHumanPreparedCurve = arm.position;
      const coefficients: number[] = [...position.coefficients];
      liftTravel(from, entering?.lift);
      liftTravel(end, leaving?.lift);
      arm = { ...arm, position: { ...position, coefficients } };
      const clear: ReturnType<typeof prepareLayPreparedLimb> =
        prepareLayPreparedLimb(body, arm);
      const remaining: ISwipeCrossing | undefined =
        crossedGlass(clear, from, start) ?? crossedGlass(clear, end, to);
      if (remaining !== undefined) {
        recordCrossing(remaining);
        continue;
      }

      function liftTravel(begin: number, lift: number | undefined): void {
        if (lift === undefined) return;
        const segment: number = position.times.indexOf(begin);
        const span: number = position.times[segment + 1]! - position.times[segment]!;
        const width: number = position.degree + 1;
        const inverse: number = 1 / span;
        // Equal offsets on the two central quintic Bezier control points
        // give 16 u^2 (1 - u)^2 after normalizing the midpoint to one.
        const terms: readonly number[] = [
          16 * inverse ** 2,
          -32 * inverse ** 3,
          16 * inverse ** 4,
        ];
        const { x, y, z }: IAutoMovieVector3 = screen.inward;
        [x, y, z].forEach((axis: number, component: number): void => {
          const first: number = (segment * 3 + component) * width + 2;
          terms.forEach((term: number, power: number): void => {
            coefficients[first + power]! -= axis * lift * term;
          });
        });
      }
    }
    return { arm, fingers };
  }
  if (travelled !== undefined) throw glassSide(travelled);
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "screen",
    value: `${props.screen.entity}.${props.screen.site}`,
    reason: fitted
      ? "no tested wrist turn keeps the displayed index pad seated and facing the glass"
      : (rejected?.reason ?? "the arm cannot reach both swipe endpoints"),
    fix: "reposition the performer or the glass so one hand turn fits the stroke",
  });

  function recordCrossing(crossing: ISwipeCrossing | undefined): void {
    if (crossing !== undefined && crossing.depth < (travelled?.depth ?? Infinity))
      travelled = crossing;
  }

  function crossedGlass(
    lay: ReturnType<typeof prepareLayPreparedLimb>,
    begin: number,
    finish: number,
  ): ISwipeCrossing | undefined {
    // Use the existing 2 ms path resolution for a moving base. A held base
    // follows the same stop curve in normalized time at any phase duration.
    const moving = context.beneath?.length;
    const steps: number = moving
      ? Math.max(32, Math.ceil((finish - begin) / HUMAN_PATH_FINEST))
      : 32;
    const postures = moving ? (freePostures ??= new Map()) : undefined;
    let crossing: ISwipeCrossing | undefined;
    for (let i = 0; i <= steps; ++i) {
      const u: number = i / steps;
      const time: number =
        i === steps ? finish : begin + (finish - begin) * u;
      let posture: IAutoMovieMotionHumanPosture | undefined = postures?.get(
        time,
      );
      if (posture === undefined) {
        posture = beneath(time);
        postures?.set(time, posture);
      }
      const placed: IAutoMovieMotionHumanPosture = lay(time, [], posture);
      for (const write of writeFingers) write(time, placed.joints);
      const depth: number = glassDepth(readPad(assemble(placed).pose));
      if (depth <= AutoMovieEngineFilmTolerance.RIGID) continue;
      if (i === 0 || i === steps) return { time, depth };
      const lift: number =
        (depth + AutoMovieEngineFilmTolerance.SITE) / (16 * (u * (1 - u)) ** 2);
      if (lift > (crossing?.lift ?? 0)) crossing = { time, depth, lift };
    }
    return crossing;
  }

  function glassDepth(bones: IAutoMovieResolvedBones): number {
    return Math.max(
      depth(bones[wrist]!.worldPosition),
      depth(pad.read(bones).point),
    );

    function depth(point: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(point, screen.first),
        screen.inward,
      );
    }
  }

  function glassSide({ time, depth }: ISwipeCrossing): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "travel",
      value: time,
      reason: `the displayed hand crosses ${(1000 * depth).toFixed(1)} mm behind the glass at ${time.toFixed(3)} s`,
      fix: "start and finish with the hand farther from the outward face of the glass",
    });
  }
}

/**
 * Resolve the fixed glass and finite width shares as world geometry.
 *
 * Adapted from AutoMovie 71aba3973e5eb28a08f51cc04124f530377faa1c,
 * `packages/motions/src/everyday/internal/swipeTouchscreenScreen.ts`.
 */
function prepareScreen(
  context: IAutoMovieMotionHumanActionContext,
  props: ISwipe,
): IScreen {
  const from: number = AutoMovieMotionHumanRefusal.Bound.within(
    "from",
    props.from,
    -0.5,
    0.5,
  );
  const to: number = AutoMovieMotionHumanRefusal.Bound.within(
    "to",
    props.to,
    -0.5,
    0.5,
  );
  const { entity, site }: ISwipe["screen"] = props.screen;
  const read: IAutoMovieMotionHumanPropReader = context.prop(entity);
  const screen: IAutoMovieAffordance | undefined = read.prop.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === site,
  );
  if (
    screen?.kind !== "surface" ||
    screen.width === undefined ||
    !Number.isFinite(screen.width) ||
    screen.width <= 0 ||
    screen.rides !== undefined ||
    screen.frame.scale.x !== 1 ||
    screen.frame.scale.y !== 1 ||
    screen.frame.scale.z !== 1 ||
    read.prop.fixed !== true ||
    read.prop.motion !== undefined ||
    read.prop.soft !== undefined ||
    read.prop.worn !== undefined ||
    read.prop.mounted !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "screen",
      value: `${entity}.${site}`,
      reason: "the swipe needs an unscaled surface with positive width on a stationary rigid fixture",
      fix: "stage a fixed prop with a unit-scale surface affordance and width",
    });
  const first: number = from * screen.width;
  const last: number = to * screen.width;
  const distance: number = AutoMovieMotionHumanRefusal.Bound.above(
    "swipe distance",
    Math.abs(last - first),
    0,
    "m",
  );
  const frame: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(
      read.frame(context.offset + props.start),
    )({ position: screen.frame.translation, rotation: screen.frame.rotation });
  const at: (p: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  return {
    first: at({ x: first, y: 0, z: 0 }),
    last: at({ x: last, y: 0, z: 0 }),
    distance,
    inward: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: -1,
      z: 0,
    }),
    forward: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
  };
}

interface ISwipe extends Pick<
  AutoMovieMotionHumanTrace.ISwipe<string>,
  "side" | "screen" | "from" | "to"
> {
  start: number;
  end: number;
  duration: number;
  travel?: readonly [approach: number, withdrawn: number];
}

interface IScreen {
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
  distance: number;
  inward: IAutoMovieVector3;
  forward: IAutoMovieVector3;
}

interface IPad {
  pad: ReturnType<typeof HumanHand.prepareFrameRead>;
  readPad: ReturnType<typeof preparePoseBones>;
  digits: readonly IAutoMovieJointPose[];
  offset: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

interface ISwipeRead {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
  target: IAutoMovieVector3;
}

interface ISwipeKey extends ISwipeRead {
  pose: IAutoMoviePose;
  bend: IAutoMovieVector3;
}

interface ISwipeRest {
  posture: IAutoMovieMotionHumanPosture;
  key: IHumanLimbKey;
}

interface ISwipeCrossing {
  time: number;
  depth: number;
  lift?: number;
}

interface ISwipeTracks {
  arm: IAutoMovieMotionHumanPreparedLimb;
  fingers: readonly IAutoMovieMotionHumanPreparedJoint[];
}

const SWIPE_FACING: number = Math.cos(
  (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);

/** Prefer the screen tangent, then the nearest available in-plane rolls. */
const SWIPE_TURNS: readonly number[] = [
  0,
  ...Array.from({ length: 180 / HUMAN_GRIP_CANDIDATES_STEP }, (_, i) => {
    const turn: number = (i + 1) * HUMAN_GRIP_CANDIDATES_STEP;
    return turn === 180 ? [turn] : [turn, -turn];
  }).flat(),
];
