import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineMotionVehicle,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3 as Vector,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSpeedProfile,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { SURFACE_GLIDE_BRAKE } from "../../internal/surface-glide/SURFACE_GLIDE_BRAKE";
import { SURFACE_GLIDE_ACQUIRE } from "../../internal/surface-glide/SURFACE_GLIDE_ACQUIRE";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../internal/pool-transitions/prepareLiveHumanLegGoal";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import { prepareHipJoints } from "../../internal/rider-placement/equestrian/prepareHipJoints";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { prepareExternalHumanFrame } from "../../internal/reference-frames/prepareExternalHumanFrame";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Prepare the board or bilateral runner stance from the declared contacts.
 *
 * The carrier posture and runner offsets follow the shared surface glide.
 * Curvature comes from the engine's arc-length path, and the lean uses its
 * motorcycle balance law (JoltPhysics 7f019b7,
 * Jolt/Physics/Vehicle/MotorcycleController.cpp, MIT).
 */
export function prepareBaseGlide<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IGlide<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const { on, phases }: IAutoMovieMotionHumanBase.IGlide<Instant> = props;
  const crouch: number = AutoMovieMotionHumanRefusal.Bound.within(
    "crouch",
    props.crouch ?? 30,
    0,
    110,
    "deg",
  );
  const { thigh, shank }: typeof body.measure = body.measure;
  const radians: number = crouch * AutoMovieEngineQuaternion.DEG2RAD;
  const chord: number = Math.hypot(
    thigh + shank * Math.cos(radians),
    shank * Math.sin(radians),
  );
  const { rotation: _entryTurn, ...start }: IAutoMovieMotionHumanPosture = entry.posture;
  const root: IAutoMovieRigidTransform = {
    position: start.root,
    rotation: humanPostureHeading(start),
  };
  const legs: Record<AutoMovieHumanSide, ReturnType<typeof prepareHumanLegGoal>> = {
    left: prepareHumanLegGoal(body, "left"),
    right: prepareHumanLegGoal(body, "right"),
  };
  const hipJoints: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const hips: ReturnType<typeof hipJoints> = hipJoints(
    start.root,
    root.rotation,
    start.joints.hips,
  );
  const lean: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareLean> =
    AutoMovieEngineMotionVehicle.prepareLean(undefined);
  const roll: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(FORWARD);
  if (!entry.feet.left.planted || !entry.feet.right.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: "unplanted foot",
      reason: "glide needs two entry plants to establish the stance",
      fix: "enter the glide on its two bearing contacts",
    });

  return on.type === "deck" ? deck(on) : runners(on);

  function deck(deck: Extract<typeof on, { type: "deck" }>): IAutoMovieMotionHumanPreparedPart {
    const left = prepareExternalHumanFrame(context, deck.feet.left);
    const right = prepareExternalHumanFrame(context, deck.feet.right);
    const leftStart: IAutoMovieRigidTransform = left.at(0);
    const rightStart: IAutoMovieRigidTransform = right.at(0);
    const opening: IAutoMovieRigidTransform = midpoint(leftStart, rightStart);
    const footOffsets: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: soleOffset("left"),
      right: soleOffset("right"),
    };
    const leftFoot: IAutoMovieMotionHumanFoot.IPlacement = placed(
      leftStart,
      footOffsets.left,
    );
    const rightFoot: IAutoMovieMotionHumanFoot.IPlacement = placed(
      rightStart,
      footOffsets.right,
    );
    const drop: number = stanceDrop(leftFoot, rightFoot);
    const bind: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(opening);
    const local: IAutoMovieRigidTransform = bind({
      ...root,
      position: { ...root.position, y: root.position.y - drop },
    });
    const tow = deck.pull === undefined ? undefined : {
      frame: prepareExternalHumanFrame(context, deck.pull.toward),
      acceleration: AutoMovieMotionHumanRefusal.Bound.within(
        "on.pull.newtons", deck.pull.newtons, 0, Infinity, "N",
      ) / body.profile.mass,
    };
    return prepareHumanPlan({
      end: phases.end,
      events: [],
      contacts: SIDES.map(
        (side): IAutoMovieMotionHumanContactWindow => ({
          part: `${side}Foot`,
          kind: "plant",
          start: 0,
          end: 1,
          socket: footOffsets[side],
          support: {
            kind: "prop",
            subject: deck.feet[side].entity ?? context.subject,
            point: deck.feet[side].site,
            carries: false,
          },
        }),
      ),
      base: { kind: "standing" },
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const a: IAutoMovieMotionFrameSample = left.sample(t);
        const b: IAutoMovieMotionFrameSample = right.sample(t);
        const frame: IAutoMovieRigidTransform = midpoint(
          a.transform,
          b.transform,
        );
        const carried: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(frame)(
          local,
        );
        const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          ACROSS,
        );
        const acceleration: IAutoMovieVector3 = Vector.scale(
          Vector.add(a.acceleration, b.acceleration),
          0.5,
        );
        const pull: number = tow === undefined || tow.acceleration === 0
          ? 0
          : Vector.dot(lateral, Vector.normalize(Vector.subtract(tow.frame.at(t).position, carried.position))) * tow.acceleration;
        const bank: number = Math.atan2(
          Vector.dot(lateral, acceleration) - pull,
          AutoMovieEngineGravity.STANDARD,
        );
        return posture(
          carried.position,
          AutoMovieEngineQuaternion.multiply(
            carried.rotation,
            roll((-bank * 180) / Math.PI),
          ),
          placed(a.transform, footOffsets.left),
          placed(b.transform, footOffsets.right),
        );
      },
    });
  }

  function runners(route: Exclude<typeof on, { type: "deck" }>): IAutoMovieMotionHumanPreparedPart {
    const from: number = phases.time(route.start);
    const to: number = phases.time(route.end);
    if (!(0 <= from && from < to && to <= phases.end))
      throw parameter("on.end", to, "give the glide an ordered window within the phases");
    const speed: number = AutoMovieMotionHumanRefusal.Bound.above(
      "on.speed",
      route.speed,
      0,
      "m/s",
    );
    const single: AutoMovieHumanSide | undefined = route.type === "edge"
      ? route.on
      : undefined;
    const leftSite: IAutoMovieRigidTransform = runnerSite(
      route.feet.left,
      "left",
    );
    const rightSite: IAutoMovieRigidTransform = runnerSite(
      route.feet.right,
      "right",
    );
    const leftContact: IAutoMovieRigidTransform = onFoot(leftSite, "left");
    const rightContact: IAutoMovieRigidTransform = onFoot(rightSite, "right");
    const startCentre: IAutoMovieVector3 = Vector.scale(
      Vector.add(leftContact.position, rightContact.position),
      0.5,
    );
    const path = AutoMovieEngineMotionPath.prepare({
      points: [startCentre, ...route.path],
    });
    if (!path.success) throw parameter("on.path", path.value, path.fix);
    const span: number = to - from;
    const average: number = path.value.length / span;
    if (average > speed || (route.stop === true && average >= speed))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "on.speed",
        value: speed,
        feasible: { kind: "range", minimum: average, maximum: Infinity, unit: "m/s" },
        reason: "the speed cap gives too little time for the path and its requested stop",
        fix: "allow more time or raise the speed cap",
      });
    const brake: number = route.stop === true
      ? Math.min(
          SURFACE_GLIDE_BRAKE * span,
          2 * (span - path.value.length / speed),
        )
      : 0;
    const cruise: number = path.value.length / (span - brake / 2);
    const trajectory: IAutoMovieSpeedProfile.IProfile = AutoMovieEngineMotionTrajectory.speedProfile(
      {
        start: from,
        speed: cruise,
        ...(brake === 0 ? {} : { deceleration: cruise / brake }),
        stretches: [
          { kind: "seconds", duration: span - brake, speed: cruise },
          ...(brake === 0 ? [] : [{ kind: "seconds" as const, duration: brake, speed: 0 }]),
        ],
      },
    );
    const strokes: readonly IStroke[] = prepareStrokes(route, from, to, single);
    const support: Record<AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow["support"]> = {
      left: HumanSupportFrame.contact(context, "leftFoot"),
      right: HumanSupportFrame.contact(context, "rightFoot"),
    };
    const first: AutoMovieEngineMotionPath.ISample = path.value.at(0);
    const inPath: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(firstFrame(first));
    const drop: number = stanceDrop(entry.feet.left, entry.feet.right);
    const localRoot: IAutoMovieRigidTransform = inPath(root);
    const localLeft: IAutoMovieRigidTransform = inPath(leftContact);
    const localRight: IAutoMovieRigidTransform = inPath(rightContact);
    const fromLeft: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(leftSite);
    const fromRight: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(rightSite);
    const identity: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const leftAnkle: IAutoMovieRigidTransform = fromLeft(identity);
    const rightAnkle: IAutoMovieRigidTransform = fromRight(identity);
    const offsets: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> = {
      left: leftAnkle,
      right: rightAnkle,
    };
    const socket: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: leftSite.position,
      right: rightSite.position,
    };
    const minJerk: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const acquireRate: number = 1 / (SURFACE_GLIDE_ACQUIRE * span);
    const brakeStart: number = to - brake;
    const brakeRate: number = brake === 0 ? 0 : 1 / brake;
    const lift: number = 0.2 * body.measure.footLength;
    const push: number = body.measure.hipHalfWidth;
    const strokeAt: Record<AutoMovieHumanSide, readonly IStroke[]> = {
      left: strokes.filter((stroke): boolean => stroke.side === "left"),
      right: strokes.filter((stroke): boolean => stroke.side === "right"),
    };
    const events: readonly IAutoMovieMotionEvent[] = strokes.map(
      (stroke, index): IAutoMovieMotionEvent => ({
        name: `push${index + 1}`,
        time: stroke.start,
      }),
    );
    const sample: AutoMovieEngineMotionPath.IPrepared["at"] = path.value.at;
    return prepareHumanPlan({
      end: phases.end,
      events,
      contacts: SIDES.flatMap(windows),
      base: { kind: "standing" },
      physicalWindow: null,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        if (t <= from) return start;
        const state: IAutoMovieSpeedProfile.IState = trajectory.at(t);
        const path: AutoMovieEngineMotionPath.ISample = sample(Math.min(state.distance, trajectory.length));
        const frame: IAutoMovieRigidTransform = firstFrame(path);
        const carry: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
          AutoMovieEngineRigidTransform.prepareCompose(frame);
        const settle: number = minJerk.share((t - from) * acquireRate);
        const upright: number = minJerk.share((t - brakeStart) * brakeRate);
        const lowered: IAutoMovieRigidTransform = carry({
          ...localRoot,
          position: Vector.addScaled(localRoot.position, UP, -drop * settle * (1 - upright)),
        });
        const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(frame.rotation, ACROSS);
        const bank: number = lean({ speed: state.speed, curvature: Vector.dot(path.curvature, lateral) });
        return posture(
          lowered.position,
          AutoMovieEngineQuaternion.multiply(lowered.rotation, roll(-bank)),
          foot("left", localLeft),
          foot("right", localRight),
        );

        function foot(side: AutoMovieHumanSide, local: IAutoMovieRigidTransform): IAutoMovieMotionHumanFoot.IPlacement {
          const stroke: IStroke | undefined = strokeAt[side].find(({ start, end }): boolean => start <= t && t < end);
          const outward: number = stroke === undefined ? 0 : minJerk.share((t - stroke.start) * stroke.outRate) *
            (1 - minJerk.share((t - stroke.middle) * stroke.returnRate));
          const raised: number = stroke === undefined || t < stroke.middle ? 0
            : lift * Math.sin(Math.PI * minJerk.share((t - stroke.middle) * stroke.returnRate));
          const height: number = single === undefined || single === side ? raised : lift * settle * (1 - upright);
          const rider: IAutoMovieRigidTransform = carry({
            ...local,
            position: {
              x: local.position.x + (side === "left" ? push : -push) * outward,
              y: local.position.y + height,
              z: local.position.z - push * outward,
            },
          });
          const ankle: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(rider)(offsets[side]);
          return { ankle: ankle.position, rotation: ankle.rotation };
        }
      },
    });

    function windows(side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] {
      const part = `${side}Foot` as const;
      const window: IAutoMovieMotionHumanContactWindow = {
        part,
        kind: "bear",
        start: 0,
        end: 1,
        support: support[side],
        socket: socket[side],
      };
      const windows: IAutoMovieMotionHumanContactWindow[] = [];
      if (from > 0) windows.push({ ...window, kind: "plant", end: from / phases.end });
      if (single === undefined || single === side) {
        let bearing: number = from;
        for (const stroke of strokeAt[side]) {
          windows.push({
            ...window,
            start: bearing / phases.end,
            end: stroke.middle / phases.end,
          });
          bearing = stroke.end;
        }
        const limit: number = route.stop === true ? to : phases.end;
        if (bearing < limit)
          windows.push({ ...window, start: bearing / phases.end, end: limit / phases.end });
      }
      if (route.stop === true)
        windows.push({ ...window, kind: "plant", start: to / phases.end });
      return windows;
    }
  }

  function prepareStrokes(
    route: Exclude<typeof on, { type: "deck" }>,
    from: number,
    to: number,
    single: AutoMovieHumanSide | undefined,
  ): readonly IStroke[] {
    let previous: number = from;
    return (route.strokes ?? []).map((stroke, i): IStroke => {
      const start: number = phases.time(stroke.start);
      const end: number = phases.time(stroke.end);
      if (!(previous <= start && start < end && end <= to) || single !== undefined)
        throw parameter(`on.strokes[${i}]`, start, "order the strokes inside the glide and leave both sides available");
      previous = end;
      const middle: number = (start + end) / 2;
      return { side: stroke.side, start, middle, end, outRate: 1 / (middle - start), returnRate: 1 / (end - middle) };
    });
  }

  function runnerSite(site: IAutoMovieMotionFrameTargetSite, side: AutoMovieHumanSide): IAutoMovieRigidTransform {
    const subject: string = site.entity ?? context.subject;
    const { prop } = context.prop(subject);
    const material: IAutoMovieAffordance | undefined = prop.affordances?.find(
      ({ id }): boolean => id === site.site,
    );
    if (material === undefined || prop.worn?.subject !== context.subject || prop.worn.bone !== `${side}Foot`)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `on.feet.${side}`,
        value: site,
        reason: "the contact must be a declared site of a runner worn on this foot",
        fix: "name a site of the runner attached to that foot",
      });
    return AutoMovieEngineRigidTransform.prepareCompose(prop.worn.offset)({
      position: material.frame.translation,
      rotation: material.frame.rotation,
    });
  }

  function onFoot(site: IAutoMovieRigidTransform, side: AutoMovieHumanSide): IAutoMovieRigidTransform {
    const { ankle, rotation } = entry.feet[side];
    return AutoMovieEngineRigidTransform.prepareCompose({ position: ankle, rotation })(
      site,
    );
  }

  function stanceDrop(left: IAutoMovieMotionHumanFoot.IPlacement, right: IAutoMovieMotionHumanFoot.IPlacement): number {
    return Math.max(dropFor(hips.left, left), dropFor(hips.right, right));

    function dropFor(hip: IAutoMovieVector3, { ankle }: IAutoMovieMotionHumanFoot.IPlacement): number {
      const across: number = Math.hypot(hip.x - ankle.x, hip.z - ankle.z);
      if (across > chord + AutoMovieEngineFilmTolerance.REFINEMENT)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "on.feet",
          value: across,
          feasible: { kind: "range", minimum: 0, maximum: chord, unit: "m" },
          reason: "the runner or deck contact is too far from its hip for the requested crouch",
          fix: "bring the feet nearer the hips or crouch less",
        });
      return Math.max(
        0,
        hip.y - ankle.y - Math.sqrt(Math.max(0, chord * chord - across * across)),
      );
    }
  }

  function soleOffset(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return prepareHumanFootOffset(body, side, "sole")(
      start.joints[`${side}Toes`]?.[0],
    );
  }

  function posture(
    root: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    left: IAutoMovieMotionHumanFoot.IPlacement,
    right: IAutoMovieMotionHumanFoot.IPlacement,
  ): IAutoMovieMotionHumanPosture {
    const angles = humanPostureHeadingAngles(rotation);
    const placement = { root, yaw: angles.yaw };
    function goal(side: AutoMovieHumanSide, foot: IAutoMovieMotionHumanFoot.IPlacement): IAutoMovieHumanLimbGoal {
      return { ...legs[side](placement, foot, false), rotation: foot.rotation };
    }
    return {
      ...start,
      ...angles,
      root,
      limbs: { leftLeg: goal("left", left), rightLeg: goal("right", right) },
    };
  }
}

const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

function midpoint(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  return {
    position: Vector.scale(Vector.add(a.position, b.position), 0.5),
    rotation: AutoMovieEngineQuaternion.prepareSlerp(a.rotation, b.rotation)(
      0.5,
    ),
  };
}

function placed(site: IAutoMovieRigidTransform, socket: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement {
  return {
    ankle: Vector.subtract(
      site.position,
      AutoMovieEngineQuaternion.rotateVector(site.rotation, socket),
    ),
    rotation: site.rotation,
  };
}

function firstFrame(sample: AutoMovieEngineMotionPath.ISample): IAutoMovieRigidTransform {
  return { position: sample.point, rotation: sample.rotation };
}

function parameter(axis: string, value: unknown, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: "the glide inputs do not fit its path or clock",
    fix,
  });
}

interface IStroke {
  side: AutoMovieHumanSide;
  start: number;
  middle: number;
  end: number;
  outRate: number;
  returnRate: number;
}
