import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
  type AutoMovieGeometryPhysicsGjkTypes as Gjk,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieMotionHumanPartKeepClear as KeepClear,
  IAutoMovieCompilerModel as Model,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { retainedPropsOf } from "../performance/retainedProps";
import { withoutValue } from "../query-answer/withoutValue";
import type { IClearanceBody } from "./IClearanceBody";
import type { IClearanceContext } from "./IClearanceContext";
import type { IClearanceEnvelope } from "./IClearanceEnvelope";

const UP: Vector = { x: 0, y: 1, z: 0 };

/**
 * Bind a non-entity clearance obstacle (`"surface"` half-space or `"aperture"`
 * rectangular opening) with exact 1-Lipschitz Euclidean signed distances.
 */
export function prepareClearanceObstacle(
  reader: Reader,
  obstacle: KeepClear.ISurface | KeepClear.IAperture,
  context?: IClearanceContext,
): IAutoMovieResult<IClearanceBody, IAutoMovieCompilerFinding, null> {
  if (obstacle.type === "surface") {
    const frame: Frame | undefined = resolveFixedSurfaceFrame(
      obstacle.frame,
      reader,
      context,
    );
    if (!frame) {
      return motionFailure(
        "motion.clearance",
        "service",
        "surface",
        "a stationary surface frame",
        "The clearance surface frame cannot be resolved statically.",
      );
    }
    const normal: Vector = V.normalize(Q.rotateVector(frame.rotation, UP));
    const origin: Vector = frame.position;
    return {
      success: true,
      value: {
        id: "surface",
        times: [],
        speed: () => 0,
        read: () => [],
        distance: (solid) => surfaceDistance(origin, normal, solid),
      },
    };
  }

  const { entity, id: apertureId } = obstacle;
  if (!context) {
    return motionFailure(
      "motion.clearance",
      "reference",
      entity,
      "a retained obstacle with an aperture affordance",
      "The obstacle has no model context to resolve its aperture.",
    );
  }
  const prop = context.snapshot.props.find(
    (candidate) => candidate.id === entity,
  );
  if (!prop?.subject || prop.soft || prop.softSpan || prop.tethers?.length) {
    return motionFailure(
      "motion.clearance",
      "reference",
      entity,
      "a rigid obstacle with a declared aperture",
      "The aperture obstacle has no rigid model.",
    );
  }
  const source: Model.ISource = prop.subject.type === "reference"
    ? {
        target: prop.subject.target,
        id: prop.subject.id,
        scope: prop.subject.scope,
      }
    : {
        target: prop.subject.type,
        id: prop.subject.id,
        scope: [
          ...(context.snapshot.selection.scope ?? []),
          { type: "performance", id: context.snapshot.selection.id },
          { type: "prop", id: entity },
        ],
      };
  const affordances = context.request.model.product(source, {
    type: "affordances",
  });
  if (!affordances.success) return withoutValue(affordances);
  const apertures = affordances.value.filter((item) =>
    item.kind === "aperture" && (apertureId === undefined || item.id === apertureId));
  if (apertures.length !== 1) {
    return motionFailure(
      "motion.clearance",
      "reference",
      apertureId ?? entity,
      "one declared aperture affordance",
      apertures.length === 0
        ? "The obstacle has no matching aperture affordance."
        : "The obstacle has multiple apertures; specify an aperture id.",
    );
  }
  const aperture = apertures[0]!;
  if (aperture.width === undefined || aperture.height === undefined
      || aperture.width <= 0 || aperture.height <= 0) {
    return motionFailure(
      "motion.clearance",
      "parameter",
      aperture.id,
      "positive aperture width and height in metres",
      "The aperture affordance is missing positive opening dimensions.",
    );
  }
  const halfWidth: number = aperture.width / 2;
  const height: number = aperture.height;
  const localAperture: Frame = {
    position: aperture.frame.translation,
    rotation: aperture.frame.rotation,
  };
  const drives: Set<string> = new Set(
    prop.tracks?.map((track) => track.articulation),
  );
  const times: number[] = [];
  for (const action of context.snapshot.timing.humans ?? []) {
    for (const part of action.parts) {
      if (part.type !== "drive" || part.props.prop !== entity) continue;
      drives.add(part.props.articulation);
      for (const anchor of action.row.instants) times.push(anchor.filmSecond);
    }
  }
  if (prop.fixed && !drives.size) {
    const worldFrame: Frame = Rigid.prepareCompose(prop.frame)(localAperture);
    const invRotation: Frame["rotation"] = Q.inverse(worldFrame.rotation);
    return {
      success: true,
      value: {
        id: `${entity}:${aperture.id}`,
        times,
        speed: () => 0,
        read: () => [],
        distance: (solid) =>
          apertureDistance(
            worldFrame.position,
            invRotation,
            halfWidth,
            height,
            solid,
          ),
      },
    };
  }
  if (drives.size) {
    return motionFailure(
      "motion.clearance",
      "service",
      aperture.id,
      "a rigid aperture without articulated deformation",
      "An articulated aperture obstacle requires live site kinematics.",
    );
  }
  const envelope: IClearanceEnvelope | null = MotionEnvelope.of(reader);
  return {
    success: true,
    value: {
      id: `${entity}:${aperture.id}`,
      times,
      speed: (start, end) => envelope?.propSpeed?.(entity, start, end) ?? null,
      read: () => [],
      distance: (solid, instant) => {
        const pose = reader.propPose(entity, instant);
        if (!pose.success) return null;
        const worldFrame: Frame = Rigid.prepareCompose(pose.value.root)(
          localAperture,
        );
        return apertureDistance(
          worldFrame.position,
          Q.inverse(worldFrame.rotation),
          halfWidth,
          height,
          solid,
        );
      },
    },
  };
}

function pointToRay(u: number, v: number, bound: number): number {
  return Math.hypot(u < bound ? bound - u : 0, v);
}

function segmentToRay(
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  bound: number,
): number {
  let best: number = Math.min(
    pointToRay(u0, v0, bound),
    pointToRay(u1, v1, bound),
  );
  const du: number = u1 - u0;
  const dv: number = v1 - v0;
  const len2: number = du * du + dv * dv;
  if (len2 > 0) {
    const tRaw: number = ((bound - u0) * du - v0 * dv) / len2;
    const t: number = tRaw < 0 ? 0 : tRaw > 1 ? 1 : tRaw;
    const d: number = pointToRay(u0 + t * du, v0 + t * dv, bound);
    if (d < best) best = d;
  }
  if (((v0 <= 0 && v1 >= 0) || (v0 >= 0 && v1 <= 0)) && v0 !== v1) {
    const t: number = -v0 / (v1 - v0);
    const uc: number = u0 + t * du;
    const d: number = uc < bound ? bound - uc : 0;
    if (d < best) best = d;
  }
  if (
    ((u0 <= bound &&
    u1 >= bound) ||
    (u0 >= bound &&
    u1 <= bound)) &&
    u0 !== u1
  ) {
    const t: number = (bound - u0) / (u1 - u0);
    const d: number = Math.abs(v0 + t * dv);
    if (d < best) best = d;
  }
  return best;
}

/** Exact 2D distance from conv({(us[i], vs[i])}) to the half-line {u >= bound, v = 0}. */
function hullToRay(
  us: readonly number[],
  vs: readonly number[],
  bound: number,
): number {
  const count: number = us.length;
  if (count === 0) return Infinity;
  if (count === 1) return pointToRay(us[0]!, vs[0]!, bound);
  let best: number = Infinity;
  for (let i: number = 0; i < count; ++i) {
    const u0: number = us[i]!;
    const v0: number = vs[i]!;
    for (let j: number = i + 1; j < count; ++j) {
      const d: number = segmentToRay(u0, v0, us[j]!, vs[j]!, bound);
      if (d < best) best = d;
    }
  }
  return best;
}

function surfaceDistance(
  origin: Vector,
  normal: Vector,
  solid: Gjk.ISolid,
): { readonly lower: number; readonly upper: number } {
  let minProj: number = Infinity;
  for (let i: number = 0; i < solid.points.length; ++i) {
    const p: Vector = solid.points[i]!;
    const proj: number = (p.x - origin.x) * normal.x
      + (p.y - origin.y) * normal.y
      + (p.z - origin.z) * normal.z;
    if (proj < minProj) minProj = proj;
  }
  const dist: number = minProj - solid.radius;
  return { lower: dist, upper: dist };
}

function apertureDistance(
  origin: Vector,
  invRotation: Frame["rotation"],
  halfWidth: number,
  height: number,
  solid: Gjk.ISolid,
): { readonly lower: number; readonly upper: number } {
  const count: number = solid.points.length;
  const xs: number[] = new Array(count);
  const negXs: number[] = new Array(count);
  const ys: number[] = new Array(count);
  const negYs: number[] = new Array(count);
  const zs: number[] = new Array(count);
  for (let i: number = 0; i < count; ++i) {
    const local: Vector = Q.rotateVector(
      invRotation,
      V.subtract(solid.points[i]!, origin),
    );
    xs[i] = local.x;
    negXs[i] = -local.x;
    ys[i] = local.y;
    negYs[i] = -local.y;
    zs[i] = local.z;
  }
  const lintel: number = hullToRay(ys, zs, height);
  const sill: number = hullToRay(negYs, zs, 0);
  const rightJamb: number = hullToRay(xs, zs, halfWidth);
  const leftJamb: number = hullToRay(negXs, zs, halfWidth);
  const dist: number = Math.min(lintel, sill, rightJamb, leftJamb) -
    solid.radius;
  return { lower: dist, upper: dist };
}

function resolveFixedSurfaceFrame(
  target: Target,
  reader: Reader,
  context?: IClearanceContext,
): Frame | undefined {
  if (target.type === "world") return target.transform;
  if (target.type === "site" && target.entity && !target.along) {
    const prop = context?.snapshot.props.find(
      (candidate) => candidate.id === target.entity,
    );
    if (!prop || !prop.fixed || prop.tracks?.length) return undefined;
    const local: Frame | undefined = retainedPropsOf(reader)?.sites.get(target.entity)?.get(
      target.site,
    );
    return local ? Rigid.prepareCompose(prop.frame)(local) : undefined;
  }
  if (target.type === "offset") {
    const base: Frame | undefined = resolveFixedSurfaceFrame(
      target.of,
      reader,
      context,
    );
    if (!base) return undefined;
    if (target.axes === "world") {
      return {
        position: V.add(base.position, target.transform.position),
        rotation: target.transform.rotation,
      };
    }
    return Rigid.prepareCompose(base)(target.transform);
  }
  return undefined;
}
