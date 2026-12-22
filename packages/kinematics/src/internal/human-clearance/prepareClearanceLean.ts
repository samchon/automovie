import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryKinematicsOperations as Kinematics,
  AutoMovieGeometryPhysics as Geometry,
  type AutoMovieGeometryPhysicsGjkTypes as Gjk,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareTrunk } from "../human-action/prepareTrunk";
import { type IRig, rigSite } from "../performance/retainedRigs";

const UP: Vector = { x: 0, y: 1, z: 0 };
const CLEARANCE_BUFFER: number = 0.002;

function resolveStaticFrame(
  target: Target,
  fixed?: (id: string, site?: string) => Frame | undefined,
): Frame | undefined {
  if (target.type === "world") return target.transform;
  if (target.type === "site" && target.entity && !target.along) return fixed?.(target.entity, target.site);
  if (target.type === "offset") {
    const base: Frame | undefined = resolveStaticFrame(target.of, fixed);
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

function solidSignedDistance(origin: Vector, normal: Vector, solid: Gjk.ISolid): number {
  let minProj: number = Infinity;
  for (let i: number = 0; i < solid.points.length; ++i) {
    const p: Vector = solid.points[i]!;
    const proj: number = (p.x - origin.x) * normal.x
      + (p.y - origin.y) * normal.y
      + (p.z - origin.z) * normal.z;
    if (proj < minProj) minProj = proj;
  }
  return minProj - solid.radius;
}

/**
 * Synthesize the minimal standing trunk lean required to keep a `keepClear`
 * passage's body regions clear of a stationary surface obstacle.
 */
export function prepareClearanceLean(
  action: IHumanAction,
  rig: IRig,
  placement: Frame,
  entered: readonly IAutoMovieJointPose[],
  fixed?: (id: string, site?: string) => Frame | undefined,
): Extract<IHumanAction.Part, { type: "trunkLean" }> | undefined {
  const { row, parts } = action;
  if (row.entryBase !== "standing" || row.overlay !== null || !rig.resolve || !rig.skeleton) return undefined;
  const body = rig.geometry ?? rig.segments;
  if (!body) return undefined;
  const passage = parts.find(
    (part): part is Extract<IHumanAction.Part, { type: "keepClear" }> =>
      part.type === "keepClear" && part.props.obstacle.type === "surface",
  );
  if (!passage || passage.props.obstacle.type !== "surface") return undefined;
  const passageProps = passage.props;
  for (let i: number = 0; i < parts.length; ++i) {
    const part = parts[i]!;
    if (part === passage || part.type === "entered" || part.type === "enteredStanding"
        || part.type === "standingEntry" || part.type === "cue" || part.type === "keepClear") continue;
    if (part.type === "stand" && !part.props.sway && !part.props.on && !part.props.side) continue;
    return undefined;
  }
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const startTime: number | undefined = times.get("start");
  const passStart: number | undefined = times.get(passage.props.start);
  const passEnd: number | undefined = times.get(passage.props.end);
  const endTime: number | undefined = times.get("end");
  if (startTime === undefined || passStart === undefined || passEnd === undefined || endTime === undefined) return undefined;
  if (startTime >= passStart || passStart > passEnd || passEnd >= endTime) return undefined;

  const surfaceFrame: Frame | undefined = resolveStaticFrame(passage.props.obstacle.frame, fixed);
  if (!surfaceFrame) return undefined;
  const normal: Vector = Q.rotateVector(surfaceFrame.rotation, UP);
  const origin: Vector = surfaceFrame.position;
  const localNormal: Vector = Q.rotateVector(Q.inverse(placement.rotation), normal);
  if (Math.abs(localNormal.x) > 1e-4 || Math.abs(localNormal.y) > 1e-4 || Math.abs(localNormal.z) < 0.999)
    return undefined;
  const azimuth: number = localNormal.z > 0 ? 0 : 180;

  let gap: number = passage.props.gap ?? 0;
  if (passage.props.gap === undefined) {
    const margin = row.defaults.find((use) => use.key === "clearance.margin");
    if (margin && margin.unit === "m" && typeof margin.value === "number" && margin.value >= 0)
      gap = margin.value;
  }
  if (gap < 0) return undefined;

  const selectedBones: Set<Bone> = new Set();
  for (let i: number = 0; i < passage.props.regions.length; ++i) {
    const region = passage.props.regions[i]!;
    const bone: Bone | undefined = region === "seat" ? "hips"
      : region === "soleLeft" || region === "heelLeft" ? "leftFoot"
      : region === "soleRight" || region === "heelRight" ? "rightFoot"
      : Kinematics.HUMANOID_SURFACE_REGION_TABLE[region]?.station.bone;
    if (!bone) return undefined;
    selectedBones.add(bone);
    if (region === "soleLeft" || region === "soleRight") {
      const toes: Bone = region === "soleLeft" ? "leftToes" : "rightToes";
      if (rig.parents.has(toes)) selectedBones.add(toes);
    }
  }
  const carrierShapes: { readonly bone: Bone; readonly shapes: readonly IAutoMoviePhysicalShape[] }[] = [];
  for (let i: number = 0; i < body.segments.length; ++i) {
    const segment = body.segments[i]!;
    if (selectedBones.has(segment.bone as Bone) && segment.shapes.length) {
      carrierShapes.push({ bone: segment.bone as Bone, shapes: segment.shapes });
    }
  }
  if (!carrierShapes.length) return undefined;

  const targetClearance: number = gap + CLEARANCE_BUFFER;
  const skeletonId: string = rig.skeleton.id;
  const resolvePose = rig.resolve;

  function measurePose(rootFrame: Frame, joints: readonly IAutoMovieJointPose[]): number {
    const posed = resolvePose({ skeleton: skeletonId, root: null, joints: [...joints] });
    const toWorld = Rigid.prepareCompose(rootFrame);
    let minDist: number = Infinity;
    for (let i: number = 0; i < carrierShapes.length; ++i) {
      const { bone, shapes } = carrierShapes[i]!;
      const localBone = rigSite(rig, posed, bone);
      if (!localBone) return -Infinity;
      const worldBone = toWorld(localBone);
      const worldTransform = Transform.of(worldBone.position, worldBone.rotation);
      for (let j: number = 0; j < shapes.length; ++j) {
        const solid = Geometry.modelSolidCore(shapes[j]!, worldTransform);
        const d: number = solidSignedDistance(origin, normal, solid);
        if (d < minDist) minDist = d;
      }
    }
    for (let i: number = 0; i < passageProps.regions.length; ++i) {
      const region = passageProps.regions[i]!;
      const localSite = rigSite(rig, posed, region);
      if (!localSite) continue;
      const worldPos: Vector = toWorld(localSite).position;
      const d: number = (worldPos.x - origin.x) * normal.x
        + (worldPos.y - origin.y) * normal.y
        + (worldPos.z - origin.z) * normal.z;
      if (d < minDist) minDist = d;
    }
    return minDist;
  }

  if (measurePose(placement, entered) >= targetClearance) return undefined;

  const limitOf = (bone: Bone): { readonly min: number; readonly max: number } | undefined => {
    const item = rig.skeleton!.bones.find((entry) => entry.bone === bone);
    const constraint = item?.constraint ?? (rig.human ? Rom[bone] : undefined);
    return constraint?.flexion ?? undefined;
  };
  const spineLimit = limitOf("spine");
  const chestLimit = limitOf("chest");
  const maxSpineDeg: number = spineLimit && chestLimit
    ? (azimuth === 0 ? spineLimit.max + chestLimit.max : -(spineLimit.min + chestLimit.min))
    : 0;
  const leftHip = limitOf("leftUpperLeg");
  const rightHip = limitOf("rightUpperLeg");
  const maxHipDeg: number = leftHip && rightHip
    ? (azimuth === 0 ? Math.min(leftHip.max, rightHip.max) : -Math.max(leftHip.min, rightHip.min))
    : 0;

  function buildPart(angle: number, share: "spine" | "hips"): Extract<IHumanAction.Part, { type: "trunkLean" }> {
    return {
      type: "trunkLean",
      props: {
        start: "start",
        end: "end",
        toward: { type: "heading", azimuth },
        share,
        angle,
        rise: { start: "start", end: passageProps.start },
        fall: { start: passageProps.end, end: "end" },
      },
    };
  }

  function evaluate(angle: number, share: "spine" | "hips"): number | undefined {
    const candidate = buildPart(angle, share);
    const track = prepareTrunk(candidate, times, placement, entered, rig);
    if (!track.success) return undefined;
    const peak = track.value.read(passStart!, false);
    return measurePose(peak.frame ?? placement, peak.joints);
  }

  for (const [share, maxDeg] of [["spine", maxSpineDeg], ["hips", maxHipDeg]] as const) {
    if (maxDeg <= 0) continue;
    const atMax: number | undefined = evaluate(maxDeg, share);
    if (atMax === undefined || atMax < targetClearance) continue;
    let lo: number = 0;
    let hi: number = maxDeg;
    for (let iter: number = 0; iter < 20 && hi - lo > Film.FILM_REFINEMENT_ANGLE; ++iter) {
      const mid: number = (lo + hi) * 0.5;
      const dist: number | undefined = evaluate(mid, share);
      if (dist !== undefined && dist >= targetClearance) hi = mid;
      else lo = mid;
    }
    return buildPart(hi, share);
  }
  return undefined;
}
