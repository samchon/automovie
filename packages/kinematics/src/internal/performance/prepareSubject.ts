import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieMesh,
  IAutoMovieModelProducts,
  IAutoMovieModelSiteSample,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { clinicalBones } from "./clinicalBones";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

/** Bind only demanded projections. Every retained frame and solid is already in world metres. */
export function prepareSubject(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
  row: IPerformanceSnapshot["performers"][number],
  demand: Reader.IRequest,
  placements: readonly IAutoMovieEnvironment.IPlacement[],
): IAutoMovieResult<{
  readonly subject: Reader.ISubject;
  readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
}, IAutoMovieCompilerFinding, null> {
  const { id, source, pose } = row;
  let model: Model.ISource | IAutoMovieModelPublication;
  let root: IAutoMovieRigidTransform;
  if (source.type === "spawn") {
    const { subject } = source;
    model = subject.type === "reference"
      ? { target: subject.target, id: subject.id, scope: subject.scope }
      : { target: subject.type, id: subject.id, scope: [...(snapshot.selection.scope ?? []),
        { type: "performance", id: snapshot.selection.id }, { type: "performer", id }] };
    root = source.frame;
  } else {
    const candidates: readonly IAutoMovieEnvironment.IPlacement[] = placements.filter((item) =>
      source.path.length === item.path.length && source.path.every((key, i) => key === item.path[i]) &&
      source.iterations.length === item.iterations.length && source.iterations.every((n, i) => n === item.iterations[i]));
    const instance: IAutoMovieEnvironment.IPlacement | undefined = candidates[0];
    if (candidates.length !== 1 || !instance?.model) return motionFailure("motion.entry", "reference",
      id, "a unique placed model", "The placement is missing, ambiguous or has no rig.");
    if (instance.anchored && snapshot.timing.actions.some((a) => a.performer === id))
      return motionFailure("motion.entry", "placement", id,
        "a movable placement", "A welded root cannot move.");
    model = instance.model;
    root = instance.frame;
  }
  const placement: IAutoMovieTransform = Transform.of(root.position, root.rotation);
  let motion: IAutoMovieMotionSample | null = null;
  let clinical: Reader.IClinical | null = null;
  if (pose && !("type" in pose)) {
    motion = { expression: null, pose: {
      ...pose, joints: [...pose.joints], helpers: pose.helpers ? [...pose.helpers] : undefined,
    } };
  } else if (pose) {
    if (typeof model === "string" || !("target" in model) || model.target !== "human")
      return motionFailure("motion.entry", "parameter", id, "a human model", "Clinical coordinates require a human.");
    const measured: IAutoMovieResult<IAutoMovieModelProducts["kinematics"], IAutoMovieCompilerFinding, null> =
      request.model.product({ target: "human", id: model.id, scope: model.scope },
      { type: "kinematics", pose: pose.pose });
    if (!measured.success) return measured;
    const { arms, legs } = pose.pose;
    clinical = {
      pose: {
        ...pose.pose,
        arms: arms ? { left: arms.left ?? {}, right: arms.right ?? {} } : undefined,
        legs: legs ? { left: legs.left ?? {}, right: legs.right ?? {} } : undefined,
      },
      projection: measured.value,
    };
  }
  const frames: Reader.IFrame[] = [];
  const requests: Reader.IFrameRequest[] = demand.frames?.filter((f) => f.performer === id) ?? [];
  const projected: Map<string, IAutoMovieRigidTransform> = new Map();
  const keypoints: boolean = demand.keypoints?.includes(id) === true;
  let bones: Reader.ISubject["bones"] = null;
  if (keypoints || requests.some((frame) => frame.type === "joint")) {
    let skeleton: IAutoMovieSkeleton | null | undefined;
    if (typeof model !== "string" && "target" in model && model.target === "human") {
      const rig = request.model.product({ target: "human", id: model.id, scope: model.scope }, { type: "humanoid" });
      if (!rig.success) return rig;
      skeleton = rig.value.skeleton;
    } else {
      const scene = request.model.product(model, { type: "scene" });
      if (!scene.success) return scene;
      skeleton = scene.value.skeleton;
    }
    if (skeleton) {
      const posed: IAutoMovieResolvedBone[] = clinical ? clinicalBones(skeleton, clinical.projection)
        : K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame)(
          motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] });
      if (keypoints) bones = K.indexResolvedBones(posed);
      for (const bone of posed)
        projected.set(bone.bone, { position: bone.worldPosition, rotation: bone.worldRotation });
    }
  }
  if (keypoints) for (const name of projected.keys())
    if (!requests.some((frame) => frame.type === "joint" && frame.path.length === 1 && frame.path[0] === name))
      requests.push({ performer: id, type: "joint", path: [name] });
  if (requests.length) {
    for (const frame of requests) {
      if (frame.type !== "part" && frame.path.length !== 1)
        return motionFailure("motion.frame", "reference", frame.path.join("/"),
          "a frame in the selected rig", "Nested paths cannot be resolved by their final name alone.");
      if (frame.type === "display-site" && (motion || clinical || row.skins))
        return motionFailure("motion.frame", "service", frame.path[0],
          "a corrected display binding", "The deformed site requires its surface binding.");
    }
    const sites: string[] = requests.filter((f) => f.type === "site" || f.type === "display-site")
      .map((f) => f.path[f.path.length - 1]!);
    let reader: IAutoMovieModelReader | undefined;
    const joints: Map<string, IAutoMovieTransform> = new Map();
    if (sites.length || requests.some((f) => f.type === "joint" && !projected.has(f.path[0]))) {
      const prepared: ReturnType<Model["prepare"]> = request.model.prepare(model, {
        tables: sites.length ? ["site"] : [], sites,
      });
      if (!prepared.success) return prepared;
      reader = prepared.value;
      for (const joint of reader.joints) {
        const parent: IAutoMovieTransform | undefined = joint.parent === null ? placement : joints.get(joint.parent);
        if (parent) joints.set(joint.id, Transform.compose(parent, joint.rest));
      }
    }
    for (const frame of requests) {
      const name: string = frame.path[frame.path.length - 1]!;
      let world: IAutoMovieTransform | undefined;
      if (frame.type === "joint") {
        const bone: IAutoMovieRigidTransform | undefined = projected.get(name);
        world = bone ? Transform.compose(placement, Transform.of(bone.position, bone.rotation)) : joints.get(name);
      } else if (frame.type === "part") {
        const features: IAutoMovieResult<IAutoMovieModelProducts["features"], IAutoMovieCompilerFinding, null> =
          request.model.product(model, { type: "features" });
        if (!features.success) return features;
        const matches: IAutoMovieModelProducts.IFeature[] = features.value.filter((f) => f.source.feature === frame.feature &&
          f.source.path.length === frame.path.length && f.source.path.every((key, i) => key === frame.path[i]));
        if (matches.length === 1) world = Transform.compose(placement, matches[0]!.frame);
      } else {
        const result: IAutoMovieResult<IAutoMovieModelSiteSample, IAutoMovieCompilerFinding, null> =
          reader!.read({ type: "site", id: name, state: {}, placement });
        if (!result.success) return result;
        world = result.value.frame;
      }
      if (!world) return motionFailure("motion.frame", "reference", name, "a unique requested frame",
        "No frame belongs to that subject and path.");
      frames.push({ ...frame, world });
    }
  }
  const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
  if (demand.shapes?.includes(id)) {
    const result: IAutoMovieResult<IAutoMovieModelProducts["solids"], IAutoMovieCompilerFinding, null> =
      request.model.product(model, { type: "solids" });
    if (!result.success) return result;
    const toWorld: ReturnType<typeof Rigid.prepareCompose> = Rigid.prepareCompose(root);
    for (const [partId, solids] of Object.entries(result.value))
      for (const shape of solids) {
        const { id: key, transform, material, ...geometry } = shape;
        shapes.push({
          id: JSON.stringify([id, partId, key]), entryId: id, partId,
          bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(root),
          frame: toWorld(transform), anchored: false, geometry,
          material: "model" in model ? model.model.surfaces[partId] ?? model.model.material : null,
        });
      }
  }
  const surfaces: Reader.ISubject["surfaces"][number][] = [];
  const bindings: Reader.ISurface[] = [];
  if (demand.display?.includes(id)) {
    const publication: ReturnType<Model["compile"]> = "model" in model
      ? { success: true, value: model } : request.model.compile(model);
    if (!publication.success) return publication;
    for (const part of publication.value.model.parts) {
      if (part.geometry.type !== "mesh") continue;
      const mesh: IAutoMovieMesh = part.geometry.mesh;
      const count: number = mesh.positions.length / 3;
      const rows: number[] = Array.from({ length: count }, (_, i) => i);
      surfaces.push(mesh);
      bindings.push({ mesh: part.id, part: [part.id], bind: publication.value.key, rows,
        physicalVertices: rows.map((i) => mesh.physicalVertices?.vertices[i] ?? i) });
    }
  }
  return { success: true, value: {
    shapes,
    subject: {
      id, root, placement: source.type === "placement" ? source : null, frames, motion, clinical, bones,
      velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 },
      surfaces, bindings, travel: [], limbs: [], layers: [], coverage: null,
    },
  } };
}
