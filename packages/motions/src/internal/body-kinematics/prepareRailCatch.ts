import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreMotionProfile,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionProfile,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { readHumanFrameProp } from "../reference-frames/readHumanFrameProp";
import { humanHandOf } from "./humanHandOf";
import { preparePoseBones } from "./preparePoseBones";

/**
 * Brake about one stationary rail without moving the displayed grip point.
 *
 * The fixed point and axis follow Godot's MIT hinge model, revision
 * 8bcb7986fa6b08727bac7d1db32920af445bf508,
 * modules/godot_physics_3d/joints/godot_hinge_joint_3d.cpp. The authored
 * arrest uses the engine's finite constant-deceleration profile.
 */
export function prepareRailCatch<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanBase.ICoast<Instant>["phases"],
  caught: IAutoMovieMotionHumanBase.ICoastCatch<Instant>,
  pose: IAutoMovieMotionHumanPosture,
  spin: IAutoMovieVector3 | undefined,
): IRailResult {
  const { body, entry } = context;
  if (entry.base.kind !== "airborne" || spin !== undefined)
    return humanValidationFailure(context, [{
      kind: "affordance", axis: "catch", value: caught,
      reason: "a fixed rail arrest requires unspun airborne drift",
      fix: "enter airborne and omit spin",
    }], 0, pose.root);
  const { end } = phases;
  const start: number = phases.time(caught.start);
  const stop: number = phases.time(caught.end);
  if (!(0 <= start && start < stop && stop <= end))
    return humanValidationFailure(context, [{
      kind: "parameter", axis: "catch.end", value: stop,
      reason: "the arrest must advance from contact to rest within the act",
      fix: "set catch.end after catch.start and within the act",
    }], 0, pose.root);
  const velocity: IAutoMovieVector3 = entry.velocity.linear;
  const hold: IAutoMovieMotionHumanBase.IHold | undefined = caught.holds[0];
  if (caught.holds.length !== 1 || hold === undefined) return refuseHold();
  const { effector, target } = hold;
  if (
    effector.type !== "hand" || hold.kind === "bear" || hold.step === true ||
    target.type !== "site" || target.entity === undefined ||
    target.entity === context.subject
  )
    return refuseHold();
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    readHumanFrameProp(context, target.entity);
  if (reader === undefined) return refuseHold();
  const { motion, point, poseAt, mounted, worn, held } = reader.prop;
  if (
    !(reader.restsThrough?.(context.offset + end) ??
      (motion === undefined && point === undefined && poseAt === undefined &&
        mounted === undefined && worn === undefined && held === undefined))
  )
    return refuseHold();
  if (
    reader.prepareSite === undefined && reader.prop.points[target.site] === undefined &&
    !reader.prop.affordances?.some((site) => site.id === target.site)
  )
    return refuseHold();
  const placed: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanFrame.prepareAt(context, { target })(start);
  if (!placed.success) return withDrift(placed);
  const rail: IAutoMovieRigidTransform = placed.value;
  const axis: IAutoMovieVector3 =
    AutoMovieCoreQuaternion.rotateVector(rail.rotation, { x: 1, y: 0, z: 0 });
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.scale(velocity, start);
  const root: IAutoMovieVector3 = AutoMovieCoreVector3.add(pose.root, offset);
  const region: "palmLeft" | "palmRight" =
    effector.side === "left" ? "palmLeft" : "palmRight";
  const surface: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions[region];
  const hand: IAutoMovieResolvedBones = preparePoseBones(body, [surface.bone])(
    entry.pose,
  );
  const palm: IAutoMovieVector3 =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      surface,
    )(hand[AutoMovieCoreBoneIndex[surface.bone]]!);
  const pivot: IAutoMovieVector3 = AutoMovieCoreVector3.add(palm, offset);
  const miss: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(pivot, rail.position),
  );
  if (miss > AutoMovieCoreFilmTolerance.SITE)
    return withContactWarnings(withDrift(humanValidationFailure(context, [{
      kind: "reach", axis: "catch.holds", value: miss,
      feasible: {
        kind: "range", minimum: 0, maximum: AutoMovieCoreFilmTolerance.SITE, unit: "m",
      },
      reason: "the displayed palm does not reach the rail on the incoming drift",
      fix: "align the hand and name its contact instant",
    }], start, pivot)), placed);

  const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    axis,
    AutoMovieCoreVector3.subtract(root, pivot),
  );
  const radius: number = AutoMovieCoreVector3.length(tangent);
  if (radius <= AutoMovieCoreFilmTolerance.REFINEMENT)
    return withContactWarnings(refuseHold(), placed);
  const radiansPerSecond: number =
    AutoMovieCoreVector3.dot(velocity, tangent) / (radius * radius);
  const duration: number = stop - start;
  const residual: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(
      velocity,
      AutoMovieCoreVector3.scale(tangent, radiansPerSecond),
    ),
  );
  if (
    radiansPerSecond === 0 ||
    residual * duration > AutoMovieCoreFilmTolerance.REFINEMENT
  )
    return withContactWarnings(withDrift(humanValidationFailure(context, [{
      kind: "parameter", axis: "catch.velocity", value: velocity,
      reason: "the incoming root motion must be tangent to the rail hinge",
      fix: "approach along the tangent to the arc around the rail",
    }], start, root)), placed);

  const rate: number = radiansPerSecond / AutoMovieCoreQuaternion.DEG2RAD;
  const travel: number = rate * duration / 2;
  const braked: ReturnType<typeof AutoMovieCoreMotionProfile.prepare> = AutoMovieCoreMotionProfile.prepare(
    {
      type: "braked",
      from: 0,
      to: travel,
      start,
      rate: Math.abs(rate),
    },
  );
  const warnings: IAutoMovieMotionError[] = [
    ...(placed.warnings ?? []),
    ...(braked.warnings ?? []).map(locate),
  ];
  const notices: Pick<IRailResult, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!braked.success)
    return withDrift({ success: false, value: null, errors: braked.errors.map(locate), ...notices });
  const profile: IAutoMovieMotionProfile.IPlan = braked.value;
  const rotate: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  const atCatch: IAutoMovieMotionHumanPosture = { ...pose, root };
  const terminal: IAutoMovieMotionHumanPosture = turned(travel);
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan({
    end,
    events: [
      { name: "catch", time: start },
      { name: "stopped", time: stop },
    ],
    contacts: [
      {
        part: humanHandOf(effector.side),
        region,
        kind: "grip",
        start: start / end,
        end: 1,
        support: { kind: "prop", subject: target.entity, point: target.site },
      },
    ],
    hands: ["left", "right"],
    base: { kind: "hanging" },
    posture(t): IAutoMovieMotionHumanPosture {
      if (t < start) return drifting(t);
      if (t === start) return atCatch;
      if (t >= stop) return terminal;
      return turned(profile.at(t).value);
    },
  });
  return { success: true, value, ...notices };

  function locate(
    source: IAutoMovieCoreKernelError<AutoMovieCoreMotionProfile.ProfileRefusal>,
  ): IAutoMovieMotionError {
    return toHumanMotionError(
      {
        kind: "parameter",
        performer: context.subject,
        axis: source.cause === "window" ? "catch.end" : "catch.velocity",
        value: source.value,
        feasible: source.feasible,
        reason: source.reason,
        fix: source.fix,
        source,
      },
      context.offset + start,
      root,
      source.severity,
    );
  }

  function turned(degrees: number): IAutoMovieMotionHumanPosture {
    return { ...atCatch, rotation: { about: pivot, turn: rotate(degrees) } };
  }

  function drifting(time: number): IAutoMovieMotionHumanPosture {
    return {
      ...pose,
      root: AutoMovieCoreVector3.addScaled(pose.root, velocity, time),
    };
  }

  function withDrift(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
  ): IRailResult {
    if (start === 0) return failure;
    const drift: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan({
      end: start,
      events: [],
      contacts: [],
      hands: ["left", "right"],
      base: entry.base,
      posture: drifting,
    });
    return { ...failure, value: { ...drift, end: start } };
  }

  function refuseHold(): IRailResult {
    return withDrift(humanValidationFailure(context, [{
      kind: "affordance",
      axis: "catch.holds",
      value: caught.holds,
      reason: "the displayed body needs one hand on a stationary rail with a nonzero hinge radius",
      fix: "name one rail grip site and keep the root off its +X axis",
    }], start, drifting(start).root));
  }
}

type IRailResult = IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  (IAutoMovieMotionHumanPreparedPart & Pick<IAutoMovieMotionHumanPrepared, "end">) | null
>;
