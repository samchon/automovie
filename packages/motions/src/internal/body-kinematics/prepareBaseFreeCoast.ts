import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionProfile,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "./humanPostureHeading";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { readHumanFrameProp } from "../../internal/reference-frames/readHumanFrameProp";

/** Prepare weightless drift and its optional fixed-rail arrest. */
export function prepareBaseFreeCoast<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ICoast<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  const { end } = props.phases;
  AutoMovieMotionHumanRefusal.Bound.above("end", end, 0, "s");
  if (props.push !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "push",
      value: props.push,
      reason: "a weightless push needs a fitted contact and release law",
      fix: "enter the coast already drifting",
    });
  if (entry.base.kind !== "airborne" && entry.base.kind !== "immersed")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      reason: "free drift starts without a bearing contact",
      fix: "enter airborne or immersed",
    });
  if ((context.beneath?.length ?? 0) !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      reason: "a preceding track would supply an independent drift trajectory",
      fix: "use free drift as the base",
    });
  const pose: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  if (props.catch !== undefined)
    return prepareRailCatch(context, props.phases, props.catch, pose, props.spin);
  const attitude: IAutoMovieQuaternion =
    entry.pose.root?.rotation ?? humanPostureHeading(pose);
  const angular: IAutoMovieVector3 =
    props.spin === undefined
      ? { x: 0, y: 0, z: 0 }
      : AutoMovieEngineQuaternion.rotateVector(
          attitude,
          AutoMovieEngineVector3.scale(props.spin, (2 * Math.PI) / end),
        );
  const rate: number = AutoMovieEngineVector3.length(angular);
  const turn: ((degrees: number) => IAutoMovieQuaternion) | undefined =
    rate === 0
      ? undefined
      : AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.scale(angular, 1 / rate),
        );
  const centre: IAutoMovieVector3 =
    turn === undefined
      ? pose.root
      : AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
          body.massModel,
        )(
          preparePoseBones(body)(
            prepareResolveHumanPosture(body)(pose).pose,
          ),
        );
  const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    centre,
    pose.root,
  );
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    entry.velocity.linear,
    AutoMovieEngineVector3.cross(angular, lever),
  );
  const at: ReturnType<typeof AutoMovieEngineAir.prepareProjectile> =
    AutoMovieEngineAir.prepareProjectile({
      origin: centre,
      velocity,
      gravity: { x: 0, y: 0, z: 0 },
    });
  const degreesPerSecond: number = rate / AutoMovieEngineQuaternion.DEG2RAD;
  return prepareHumanPlan({
    end,
    events: [],
    contacts: [],
    hands: ["left", "right"],
    base: entry.base,
    posture(t): IAutoMovieMotionHumanPosture {
      if (t === 0) return pose;
      const { position } = at(t);
      if (turn === undefined) return { ...pose, root: position };
      const rotation: IAutoMovieQuaternion = turn(degreesPerSecond * t);
      return {
        ...pose,
        root: AutoMovieEngineVector3.subtract(position, lever),
        rotation: { about: position, turn: rotation },
      };
    },
  });
}

/**
 * Brake about one stationary rail without moving the displayed grip point.
 *
 * The fixed point and axis follow Godot's MIT hinge model, revision
 * 8bcb7986fa6b08727bac7d1db32920af445bf508,
 * modules/godot_physics_3d/joints/godot_hinge_joint_3d.cpp. The authored
 * arrest uses the engine's finite constant-deceleration profile.
 */
function prepareRailCatch<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanBase.ICoast<Instant>["phases"],
  caught: IAutoMovieMotionHumanBase.ICoastCatch<Instant>,
  pose: IAutoMovieMotionHumanPosture,
  spin: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  if (entry.base.kind !== "airborne" || spin !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "catch", value: caught,
      reason: "a fixed rail arrest requires unspun airborne drift",
      fix: "enter airborne and omit spin",
    });
  const { end } = phases;
  const start: number = phases.time(caught.start);
  const stop: number = phases.time(caught.end);
  if (!(0 <= start && start < stop && stop <= end && end < Infinity))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "catch.end", value: stop,
      reason: "the arrest must advance from contact to rest within the finite act",
      fix: "set catch.end after catch.start and within the act",
    });
  const hold: IAutoMovieMotionHumanBase.IHold | undefined = caught.holds[0];
  if (caught.holds.length !== 1 || hold === undefined) refuseHold();
  const { effector, target } = hold;
  if (
    effector.type !== "hand" || hold.kind === "bear" || hold.step === true ||
    target.type !== "site" || target.entity === undefined ||
    target.entity === context.subject
  )
    refuseHold();
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    readHumanFrameProp(context, target.entity);
  if (reader === undefined) refuseHold();
  const { motion, point, poseAt, mounted, worn, held } = reader.prop;
  if (
    !(reader.restsThrough?.(context.offset + end) ??
      (motion === undefined && point === undefined && poseAt === undefined &&
        mounted === undefined && worn === undefined && held === undefined))
  )
    refuseHold();
  if (
    reader.prepareSite === undefined && reader.prop.points[target.site] === undefined &&
    !reader.prop.affordances?.some((site) => site.id === target.site)
  )
    refuseHold();
  const rail: IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target })(start);
  const axis: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(rail.rotation, { x: 1, y: 0, z: 0 });
  const velocity: IAutoMovieVector3 = entry.velocity.linear;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    velocity,
    start,
  );
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(pose.root, offset);
  const region: "palmLeft" | "palmRight" =
    effector.side === "left" ? "palmLeft" : "palmRight";
  const surface: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions[region];
  const hand: IAutoMovieResolvedBones = preparePoseBones(body, [surface.bone])(
    entry.pose,
  );
  const palm: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      surface,
    )(hand[AutoMovieEngineBoneIndex[surface.bone]]!);
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(palm, offset);
  const miss: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(pivot, rail.position),
  );
  if (miss > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: "catch.holds", value: miss,
      feasible: {
        kind: "range", minimum: 0, maximum: AutoMovieEngineFilmTolerance.SITE, unit: "m",
      },
      reason: "the displayed palm does not reach the rail on the incoming drift",
      fix: "align the hand and name its contact instant",
    });

  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    axis,
    AutoMovieEngineVector3.subtract(root, pivot),
  );
  const radius: number = AutoMovieEngineVector3.length(tangent);
  if (radius <= AutoMovieEngineFilmTolerance.REFINEMENT) refuseHold();
  const radiansPerSecond: number =
    AutoMovieEngineVector3.dot(velocity, tangent) / (radius * radius);
  const duration: number = stop - start;
  const residual: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      velocity,
      AutoMovieEngineVector3.scale(tangent, radiansPerSecond),
    ),
  );
  if (radiansPerSecond === 0 || residual * duration > AutoMovieEngineFilmTolerance.REFINEMENT)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "catch.velocity", value: velocity,
      reason: "the incoming root motion must be tangent to the rail hinge",
      fix: "approach along the tangent to the arc around the rail",
    });

  const rate: number = radiansPerSecond / AutoMovieEngineQuaternion.DEG2RAD;
  const travel: number = rate * duration / 2;
  const profile: IAutoMovieMotionProfile.IPlan = AutoMovieEngineMotionProfile.prepare(
    {
      type: "braked",
      from: 0,
      to: travel,
      start,
      rate: Math.abs(rate),
    },
  );
  const rotate: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const atCatch: IAutoMovieMotionHumanPosture = { ...pose, root };
  const terminal: IAutoMovieMotionHumanPosture = turned(travel);
  return prepareHumanPlan({
    end,
    events: [{ name: "catch", time: start }, { name: "stopped", time: stop }],
    contacts: [{
      part: effector.side === "left" ? "leftHand" : "rightHand",
      region,
      kind: "grip",
      start: start / end,
      end: 1,
      support: { kind: "prop", subject: target.entity, point: target.site },
    }],
    hands: ["left", "right"],
    base: { kind: "hanging" },
    posture(t): IAutoMovieMotionHumanPosture {
      if (t < start)
        return {
          ...pose,
          root: AutoMovieEngineVector3.add(
            pose.root, AutoMovieEngineVector3.scale(velocity, t),
          ),
        };
      if (t === start) return atCatch;
      if (t >= stop) return terminal;
      return turned(profile.at(t).value);
    },
  });

  function turned(degrees: number): IAutoMovieMotionHumanPosture {
    return { ...atCatch, rotation: { about: pivot, turn: rotate(degrees) } };
  }

  function refuseHold(): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "catch.holds",
      value: caught.holds,
      reason: "the displayed body needs one hand on a stationary rail with a nonzero hinge radius",
      fix: "name one rail grip site and keep the root off its +X axis",
    });
  }
}
