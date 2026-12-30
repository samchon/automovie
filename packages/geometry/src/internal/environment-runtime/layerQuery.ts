import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentGround,
  IAutoMovieErrorBase,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  acosBinary64,
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { inverse, prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { planRoute as runPlanRoute } from "../route-plan/planRoute";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentGround } from "./environmentGround";
import { groundShape } from "./groundShape";
import { isUprightFrame } from "./isUprightFrame";

/** Ground, gravity-slope and route queries operating in a turned layer's `+Y` frame. */
export namespace layerQuery {
  /** Ground observation answered in a layer's frame with world position and world unit normal. */
  export interface IGroundHit {
    readonly spaceId: string;
    readonly surfaceId: string;
    /** World hit point on the supporting surface, metres. */
    readonly position: IAutoMovieVector3;
    /** World unit upward normal of the supporting surface at {@link position}. */
    readonly normal: IAutoMovieVector3;
    /** World unit `+Y` direction of the owning layer frame. */
    readonly layerUp: IAutoMovieVector3;
    /** Height along the layer's `+Y` axis, metres (equals world Y when upright). */
    readonly height: number;
    /** Local rise per metre in the layer's frame. */
    readonly slope: number;
    readonly material: IAutoMovieEnvironmentGround["material"];
    readonly acoustic: IAutoMovieEnvironmentGround["acoustic"];
    readonly availableStart: number | null;
  }

  /** Finding reporting when staging gravity and a layer's `+Y` differ past the body's slope limit. */
  export interface IGravitySlopeFinding extends IAutoMovieErrorBase<"route", "gravity-slope"> {
    readonly angleDeg: number;
    readonly measuredSlope: number;
    readonly boundSlope: number;
    readonly layerUp: IAutoMovieVector3;
    readonly gravity: IAutoMovieVector3;
  }

  /**
   * Prepare lazy per-layer ground queries that return world positions and world normals
   * in each layer's own frame. Unqueried layers never touch their patches.
   */
  export function prepareGround(
    state: Pick<IEnvironmentState, "layout" | "patches">,
  ): (query: {
    readonly spaceId: string;
    readonly position: IAutoMovieVector3;
    readonly surfaceId?: string;
    readonly below?: boolean;
  }) => IGroundHit | null {
    const spaceFrames = new Map<string, IAutoMovieRigidTransform>();
    for (const space of state.layout.spaces) {
      if (space.frame && !isUprightFrame(space.frame)) {
        spaceFrames.set(space.id, space.frame);
      }
    }
    interface IPreparedLayer {
      readonly reader: ReturnType<typeof environmentGround>;
      readonly rotation: IAutoMovieQuaternion | undefined;
      readonly toLocal: ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined;
      readonly toWorld: ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined;
      readonly layerUp: IAutoMovieVector3;
    }
    const cache = new Map<string, IPreparedLayer>();

    return ({ spaceId, position, surfaceId, below = false }): IGroundHit | null => {
      let prepared = cache.get(spaceId);
      if (!prepared) {
        const layerPatches = state.patches.filter((p) => p.support.spaceId === spaceId);
        const frame: IAutoMovieRigidTransform | undefined = spaceFrames.get(spaceId);
        const rotation: IAutoMovieQuaternion | undefined = frame?.rotation;
        const frozenFrame: IAutoMovieRigidTransform | undefined =
          frame && rotation ? { position: frame.position, rotation } : undefined;
        prepared = {
          reader: environmentGround(layerPatches, new Set([spaceId]), spaceFrames, true),
          rotation,
          toLocal: frozenFrame ? preparePoint(inverse(frozenFrame)) : undefined,
          toWorld: frozenFrame ? preparePoint(frozenFrame) : undefined,
          layerUp: isUprightFrame.up(frozenFrame),
        };
        cache.set(spaceId, prepared);
      }
      const { reader, rotation, toLocal, toWorld, layerUp } = prepared;
      const localPoint: IAutoMovieVector3 = toLocal ? toLocal(position) : position;
      const raw = reader({
        spaceId,
        ...(surfaceId !== undefined ? { surfaceId } : {}),
        x: position.x,
        z: position.z,
        ...(below || toLocal ? { below: position.y } : {}),
      });
      if (raw === null) return null;
      const riseX: number = raw.risePerX ?? raw.facets[0]?.risePerX ?? 0;
      const riseZ: number = raw.risePerZ ?? raw.facets[0]?.risePerZ ?? 0;
      const normLen: number = hypotBinary64(-riseX, 1, -riseZ);
      const localNormal: IAutoMovieVector3 = {
        x: -riseX / normLen,
        y: 1 / normLen,
        z: -riseZ / normLen,
      };
      const worldPos: IAutoMovieVector3 = toWorld
        ? toWorld({ x: localPoint.x, y: raw.height, z: localPoint.z })
        : { x: position.x, y: raw.height, z: position.z };
      const worldNormal: IAutoMovieVector3 = rotation
        ? rotateVector(rotation, localNormal)
        : localNormal;
      return {
        spaceId: raw.spaceId,
        surfaceId: raw.surfaceId,
        position: worldPos,
        normal: worldNormal,
        layerUp,
        height: raw.height,
        slope: hypotBinary64(riseX, riseZ),
        material: raw.material,
        acoustic: raw.acoustic,
        availableStart: raw.availableStart,
      };
    };
  }

  /**
   * Compare a layer's `+Y` direction against staging gravity without moving any body.
   * Returns a finding when the tangent of the angle between `layerUp` and `-gravity`
   * exceeds `maxSlope`, or `null` when within tolerance (or when `gravity` is zero).
   */
  export function checkGravitySlope(
    layerUp: IAutoMovieVector3,
    gravity: IAutoMovieVector3,
    maxSlope: number,
  ): IGravitySlopeFinding | null {
    const gLen: number = hypotBinary64(gravity.x, gravity.y, gravity.z);
    const uLen: number = hypotBinary64(layerUp.x, layerUp.y, layerUp.z);
    if (gLen <= 0 || uLen <= 0) return null;
    const gx: number = -gravity.x / gLen;
    const gy: number = -gravity.y / gLen;
    const gz: number = -gravity.z / gLen;
    const ux: number = layerUp.x / uLen;
    const uy: number = layerUp.y / uLen;
    const uz: number = layerUp.z / uLen;
    const cosTheta: number = Math.max(-1, Math.min(1, ux * gx + uy * gy + uz * gz));
    const sinTheta: number = hypotBinary64(
      uy * gz - uz * gy,
      uz * gx - ux * gz,
      ux * gy - uy * gx,
    );
    const angleDeg: number = acosBinary64(cosTheta) * RAD2DEG;
    const measuredSlope: number = cosTheta <= 0 ? Infinity : sinTheta / cosTheta;
    const tol: number = weldDistance(1 + maxSlope);
    if (cosTheta > 0 && sinTheta <= maxSlope * cosTheta + tol) return null;
    return {
      domain: "route",
      kind: "gravity-slope",
      severity: "warning",
      path: "$input.gravity",
      value: measuredSlope,
      expected: `Gravity aligned with layer +Y within slope ${maxSlope}`,
      reason: `Gravity differs from layer +Y by ${angleDeg.toFixed(2)} deg (slope ${measuredSlope === Infinity ? "overhanging" : measuredSlope.toFixed(4)}), exceeding body slope limit ${maxSlope}.`,
      fix: "Align staging gravity with the layer frame or increase body slope capability.",
      angleDeg,
      measuredSlope,
      boundSlope: maxSlope,
      layerUp: { x: ux, y: uy, z: uz },
      gravity,
    };
  }

  /**
   * Plan a route in a layer's own `+Y` frame and return world points and world rotations.
   *
   * Upright layers delegate directly to `planRoute` for bit-for-bit identical results.
   * Turned layers read only their own patches and never touch unvisited layers.
   */
  export function planTurnedRoute(props: {
    readonly state: Pick<IEnvironmentState, "layout" | "patches" | "collisions">;
    readonly spaceId: string;
    readonly from: IAutoMovieRoutePlan.IPlacement;
    readonly to: IAutoMovieRoutePlan.IPlacement;
    readonly body: IAutoMovieRoutePlan.IBody;
    readonly spacing: number;
    readonly most: number;
    readonly clearance?: number;
    readonly at?: number;
    readonly gravity?: IAutoMovieVector3;
    readonly digest: (value: unknown) => string;
  }): {
    readonly result: IAutoMovieResult<
      IAutoMovieRoutePlan.IRoute,
      IAutoMovieRouteError,
      IAutoMovieRoutePlan.IRoute | null
    >;
    readonly layerUp: IAutoMovieVector3;
    readonly gravityFinding: IGravitySlopeFinding | null;
  } {
    const { state, spaceId, from, to, body, spacing, most, clearance, at = 0, gravity, digest } = props;
    const space = state.layout.spaces.find((s) => s.id === spaceId);
    const frame: IAutoMovieRigidTransform | undefined =
      space?.frame && !isUprightFrame(space.frame) ? space.frame : undefined;
    const layerUp: IAutoMovieVector3 = isUprightFrame.up(frame);
    const gravityFinding: IGravitySlopeFinding | null = gravity
      ? checkGravitySlope(layerUp, gravity, body.slope)
      : null;

    if (!frame) {
      const scene: IAutoMovieRoutePlan.IStanding[] = state.collisions.filter(
        (shape) => shape.geometry.kind !== "ground" || shape.geometry.spaceId === spaceId,
      );
      const result = runPlanRoute({
        scene,
        at,
        body,
        from,
        to,
        spacing,
        most,
        ...(clearance !== undefined ? { clearance } : {}),
      });
      return { result, layerUp, gravityFinding };
    }

    const invFrame: IAutoMovieRigidTransform = inverse(frame);
    const toLocalPoint = preparePoint(invFrame);
    const toLocalFrame = prepareCompose(invFrame);
    const toWorldPoint = preparePoint(frame);
    const localScene: IAutoMovieRoutePlan.IStanding[] = [];
    const localGrounds = new Set<string>();

    for (const patch of state.patches) {
      if (patch.support.spaceId !== spaceId || !patch.walkable) continue;
      if (patch.support.availableStart !== null && patch.support.availableStart > at) continue;
      const { layerFrame: _frame, ...rest } = patch;
      const localPatch: IEnvironmentState.IPatch = {
        ...rest,
        support: {
          ...patch.support,
          boundary: patch.support.boundary.map(toLocalPoint),
          holes: patch.support.holes.map((ring) => ring.map(toLocalPoint)),
        },
      };
      const localShape = groundShape(localPatch, digest);
      localScene.push(localShape);
      localGrounds.add(localShape.id);
    }

    for (const shape of state.collisions) {
      if (shape.geometry.kind === "ground" || localGrounds.has(shape.id)) continue;
      const localSolidFrame: IAutoMovieRigidTransform = toLocalFrame(shape.frame);
      localScene.push({
        ...shape,
        frame: localSolidFrame,
        bounds: transformBounds(shape.bounds, toLocalPoint),
      });
    }

    const localFrom: IAutoMovieRoutePlan.IPlacement = toLocalPlacement(from, toLocalPoint, invFrame.rotation);
    const localTo: IAutoMovieRoutePlan.IPlacement = toLocalPlacement(to, toLocalPoint, invFrame.rotation);
    const localResult = runPlanRoute({
      scene: localScene,
      at,
      body,
      from: localFrom,
      to: localTo,
      spacing,
      most,
      ...(clearance !== undefined ? { clearance } : {}),
    });

    const liftPlace = (place: IAutoMovieRoutePlan.IPlace): IAutoMovieRoutePlan.IPlace => ({
      position: toWorldPoint(place.position),
      rotation: multiply(frame.rotation, place.rotation),
      heading: place.heading,
    });
    const liftRoute = (route: IAutoMovieRoutePlan.IRoute): IAutoMovieRoutePlan.IRoute => ({
      ...route,
      pieces: route.pieces.map((piece) => ({
        ...piece,
        from: liftPlace(piece.from),
        to: liftPlace(piece.to),
      })),
    });

    if (localResult.success) {
      return {
        result: { success: true, value: liftRoute(localResult.value) },
        layerUp,
        gravityFinding,
      };
    }
    return {
      result: {
        success: false,
        value: localResult.value ? liftRoute(localResult.value) : null,
        errors: localResult.errors.map((err) => ({
          ...err,
          place: liftPlace(err.place),
          taken: err.taken ? { ...err.taken, place: liftPlace(err.taken.place) } : null,
        })),
      },
      layerUp,
      gravityFinding,
    };
  }

  /** Exact sagitta (chord-to-arc deviation) for `count` equal flat chords inscribed in a ring of `radius`. */
  export function ringChordSagitta(radius: number, count: number): number {
    const halfAngleRad: number = (180 / count) * DEG2RAD;
    return radius * (1 - cosBinary64(halfAngleRad));
  }

  /** Minimum whole number of equal flat floor chords on a ring of `radius` whose sagitta does not exceed `maxSagitta`. */
  export function minimumRingFloors(radius: number, maxSagitta: number): number {
    const halfAngleRad: number = acosBinary64(Math.max(-1, Math.min(1, 1 - maxSagitta / radius)));
    return Math.ceil(Math.PI / halfAngleRad);
  }
}

function toLocalPlacement(
  placement: IAutoMovieRoutePlan.IPlacement,
  toLocalPoint: (p: IAutoMovieVector3) => IAutoMovieVector3,
  invRotation: IAutoMovieQuaternion,
): IAutoMovieRoutePlan.IPlacement {
  const position: IAutoMovieVector3 = toLocalPoint(placement.position);
  if (placement.heading === undefined) return { position };
  const rad: number = placement.heading * DEG2RAD;
  const worldForward: IAutoMovieVector3 = { x: sinBinary64(rad), y: 0, z: cosBinary64(rad) };
  const localForward: IAutoMovieVector3 = rotateVector(invRotation, worldForward);
  const heading: number = ((atan2Binary64(localForward.x, localForward.z) * RAD2DEG) % 360 + 360) % 360;
  return { position, heading };
}

function transformBounds(
  bounds: IAutoMovieEnvironmentCollisionShape["bounds"],
  mapPoint: (p: IAutoMovieVector3) => IAutoMovieVector3,
): IAutoMovieEnvironmentCollisionShape["bounds"] {
  const xs = [bounds.min.x, bounds.max.x];
  const ys = [bounds.min.y, bounds.max.y];
  const zs = [bounds.min.z, bounds.max.z];
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        const p = mapPoint({ x, y, z });
        if (p.x < min.x) min.x = p.x;
        if (p.y < min.y) min.y = p.y;
        if (p.z < min.z) min.z = p.z;
        if (p.x > max.x) max.x = p.x;
        if (p.y > max.y) max.y = p.y;
        if (p.z > max.z) max.z = p.z;
      }
    }
  }
  return { min, max };
}
