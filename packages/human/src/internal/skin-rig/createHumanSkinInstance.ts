import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryArkitChannels,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics, AutoMovieCoreValidation } from "@automovie/core";
import type {
  AutoMovieArkitChannel,
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  AutoMovieViseme,
  IAutoMovieBlendshapeChannel,
  IAutoMovieBone,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieExpression,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieHumanSkinInstanceStats,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieHumanSkinPoint,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieJointPose,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";
import { supportsHumanJawChannel } from "./supportsHumanJawChannel";

/**
 * Create an independent mutable pose instance backed by an immutable prepared
 * realistic Human shape.
 *
 * The instance places its pose as `AutoMovieRenderPlayer` does: each ARKit
 * channel of `expressionWeights` moves the joints the model binds to it by its
 * weight clamped to `[0, 1]`, the skeleton's helpers add the shares of the
 * bones they follow, and the placed pose drives the skin, its correctives and
 * the helper frames. Bone gaze consumes its eye channels. The remaining
 * expression channels drive matching undriven shapes on the body and mouth.
 *
 * A `viseme_<name>` weight is that viseme speaking: it drives its target and
 * moves the joints the model's visemes bind (`IAutoMovieModel.visemeJoints`),
 * which the visemes take over from their channels by the speaking share, as
 * the player resolves a line's visemes. Silence has no speaking share.
 */
export function createHumanSkinInstance(
  prepared: IAutoMovieHumanPreparedSkin,
  body: (() => AutoMovieGeometryImplicitSkinning.IMeshPlacement) | undefined,
  tongue?: () => AutoMovieGeometryImplicitSkinning.IMeshPlacement,
): IAutoMovieHumanSkinInstance {
  const bonesByName: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    prepared.skeleton.bones.map(
      (b: IAutoMovieBone): [AutoMovieHumanoidBone, IAutoMovieBone] => [
        b.bone,
        b,
      ],
    ),
  );
  const resolvePose: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    prepared.skeleton,
    prepared.jointAxes,
    prepared.restFrames,
  );
  const helpers: readonly IAutoMovieHelperBone[] =
    prepared.skeleton.helpers ?? [];
  let skinInto: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> | undefined;
  let contact: AutoMovieGeometryImplicitSkinning.IMeshPlacement | undefined;
  const bindings: readonly IAutoMovieExpressionJoint[] =
    prepared.model.expressionJoints ?? [];
  const visemeBindings: readonly IAutoMovieVisemeJoint[] =
    prepared.model.visemeJoints ?? [];
  const resolveJoints: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveExpressionJoints
  > = AutoMovieCoreKinematics.prepareResolveExpressionJoints(
    prepared.skeleton,
    bindings,
    visemeBindings,
  );
  // Body and mouth parts read the same resolved channels per pose revision.
  const resolvedWeights: Map<string, number> = new Map();
  const lookAt: ReturnType<typeof AutoMovieCoreKinematics.prepareResolveLookAt> = AutoMovieCoreKinematics.prepareResolveLookAt(
    prepared.model.lookAt,
  );
  // The drivers read their sources' clinical angles through the same axes
  // and rest frames the pose resolves with.
  const follow: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveHelperFollow
  > = AutoMovieCoreKinematics.prepareResolveHelperFollow(
    prepared.skeleton,
    prepared.jointAxes,
    prepared.restFrames,
  );
  const targets: readonly IAutoMovieMeshMorphTarget[] =
    prepared.bodyMesh.targets ?? [];
  const readDrivenMorphs: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
    AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
  const targetIndexByName: Map<string, number> = new Map(
    targets.map(
      (t: IAutoMovieMeshMorphTarget, index: number): [string, number] => [
        t.name,
        index,
      ],
    ),
  );
  const drivenTargetNames: Set<string> = new Set(
    targets
      .filter((t: IAutoMovieMeshMorphTarget): boolean => t.driver !== undefined && t.driver !== null)
      .map((t: IAutoMovieMeshMorphTarget): string => t.name),
  );
  let disposed: boolean = false;
  let poseRevision: number = 0;
  let poseUpdates: number = 0;
  let currentPose: IAutoMoviePose = {
    skeleton: prepared.skeleton.id,
    root: null,
    joints: [],
  };
  let expressionWeights: Record<string, number> = {};

  // Cached per poseRevision; allocated once per instance, released on dispose.
  let cachedRevision: number = -1;
  let cachedPlaced: IAutoMoviePose = currentPose;
  let cachedBones: readonly IAutoMovieResolvedBone[] = prepared.restBones;
  let morphRevision: number = -1;
  let bodyRevision: number = -1;
  let cachedDriven: (number | undefined)[] = [];
  let cachedMorphs: (number | undefined)[] = [];
  let positionBuffer: Float64Array | null = null;
  // A bone-only caller needs no part buffers or copies of mouth weights.
  // Allocate the reader on first use, as Three.js r187 does for the bone
  // texture in WebGLRenderer (src/renderers/WebGLRenderer.js, line 2707).
  const parts: Map<string, IPosedPart> = new Map();

  function preparePart(name: string): IPosedPart {
    const eye: IAutoMovieHumanPreparedSkinEye | undefined = prepared.eyeMeshes.find(
      (item: IAutoMovieHumanPreparedSkinEye): boolean => item.name === name,
    );
    if (eye !== undefined) {
      // prepareResolvePose keeps the parent-first order across revisions.
      const index: number = cachedBones.findIndex(
        (bone: IAutoMovieResolvedBone): boolean => bone.bone === eye.bone,
      );
      const rest: IAutoMovieResolvedBone = prepared.restBones.find(
        (bone: IAutoMovieResolvedBone): boolean => bone.bone === eye.bone,
      )!;
      const inverse: IAutoMovieQuaternion = invQuat(rest.worldRotation);
      const local: ArrayLike<number> =
        readPreparedMeshBuffers(eye.mesh)?.positions ?? eye.mesh.positions;
      return {
        revision: -1,
        buffer: new Float64Array(local.length),
        pose: (out: Float64Array): void => {
          // The globe rides its bone rigidly, carried from the bone's rest
          // frame to its posed frame about the rest origin.
          const posed: IAutoMovieResolvedBone = cachedBones[index]!;
          const turn: IAutoMovieQuaternion = mulQuat(posed.worldRotation, inverse);
          const qx: number = turn.x;
          const qy: number = turn.y;
          const qz: number = turn.z;
          const qw: number = turn.w;
          const wx: number = posed.worldPosition.x;
          const wy: number = posed.worldPosition.y;
          const wz: number = posed.worldPosition.z;
          for (let v: number = 0; v < local.length; v += 3) {
            const px: number = local[v]!;
            const py: number = local[v + 1]!;
            const pz: number = local[v + 2]!;
            const tx: number = 2 * (qy * pz - qz * py);
            const ty: number = 2 * (qz * px - qx * pz);
            const tz: number = 2 * (qx * py - qy * px);
            out[v] = wx + (px + qw * tx + (qy * tz - qz * ty));
            out[v + 1] = wy + (py + qw * ty + (qz * tx - qx * tz));
            out[v + 2] = wz + (pz + qw * tz + (qx * ty - qy * tx));
          }
        },
      };
    }

    const part: IAutoMovieHumanPreparedSkinMouthPart | undefined =
      prepared.mouthMeshes.find(
        (item: IAutoMovieHumanPreparedSkinMouthPart): boolean => item.name === name,
      );
    if (part === undefined)
      throw new Error(
        `IAutoMovieHumanSkinInstance.partPositions: no eye or mouth part "${name}"`,
      );
    const mesh: IAutoMovieMesh = part.mesh;
    const placement: AutoMovieGeometryImplicitSkinning.IMeshPlacement | undefined =
      part.name === "mouth.tongue" ? tongue?.() : undefined;
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> | undefined =
      placement
        ? undefined
        : AutoMovieGeometrySkinning.prepareSkinMeshInto(
            viewPreparedMesh(mesh),
            prepared.restBones,
            helpers,
          );
    const partTargets: readonly IAutoMovieMeshMorphTarget[] =
      mesh.targets ?? [];
    const readPartMorphs: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(partTargets);
    return {
      revision: -1,
      buffer: new Float64Array(
        (readPreparedMeshBuffers(mesh)?.positions ?? mesh.positions).length,
      ),
      pose: (out: Float64Array): void => {
        const driven: (number | undefined)[] = readPartMorphs(cachedPlaced);
        let morphs: (number | undefined)[] = driven;
        partTargets.forEach(
          (target: IAutoMovieMeshMorphTarget, index: number): void => {
            const value: number | undefined = resolvedWeights.get(target.name);
            if (value === undefined || (target.driver ?? null) !== null) return;
            if (placement && morphs === driven) morphs = driven.slice();
            morphs[index] = value;
          },
        );
        if (placement)
          placement.project(cachedBones, out, driven, cachedPlaced.helpers, morphs);
        else skin!(cachedBones, out, morphs, cachedPlaced.helpers);
      },
    };
  }

  function assertAlive(): void {
    if (disposed)
      throw new Error("IAutoMovieHumanSkinInstance has been disposed");
  }

  function ensureEvaluated(): void {
    assertAlive();
    if (cachedRevision === poseRevision) return;
    // Resolve joints, gaze and helper follow in the player's order. Bone
    // gaze consumes its channels so they cannot also move carried shapes.
    const blendshapes: IAutoMovieBlendshapeChannel[] = [];
    const visemes: IAutoMovieHumanVisemeWeights = {};
    resolvedWeights.clear();
    for (const [name, weight] of Object.entries(expressionWeights))
      if (AutoMovieGeometryArkitChannels.has(name as AutoMovieArkitChannel))
        blendshapes.push({ channel: name as AutoMovieArkitChannel, weight });
      else if (name.startsWith("viseme_"))
        visemes[name.slice("viseme_".length) as AutoMovieViseme] = weight;
      else
        resolvedWeights.set(
          name,
          AutoMovieCoreKinematics.clampExpressionWeight(weight),
        );
    const expression: IAutoMovieExpression = {
      preset: "neutral",
      intensity: 0,
      blendshapes,
    };
    const sample: IAutoMovieMotionSample = lookAt(
      resolveJoints({ pose: currentPose, expression }, visemes),
    );
    cachedPlaced = follow(sample.pose);
    cachedBones = resolvePose(cachedPlaced);
    for (const [name, weight] of AutoMovieCoreKinematics.expressionChannelWeights(
      sample.expression,
    ))
      resolvedWeights.set(name, weight);
    for (const [name, weight] of AutoMovieCoreKinematics.visemeExpressionWeights(
      resolvedWeights,
      visemes,
      bindings,
      visemeBindings,
    ))
      resolvedWeights.set(name, weight);
    cachedRevision = poseRevision;
  }

  /** Keep driver-only weights for strain and the full surface for contact. */
  function ensureMorphs(): void {
    ensureEvaluated();
    if (morphRevision === poseRevision) return;
    cachedDriven = readDrivenMorphs(cachedPlaced);
    cachedMorphs = cachedDriven;
    for (const [name, value] of resolvedWeights) {
      const idx: number | undefined = targetIndexByName.get(name);
      if (idx === undefined || drivenTargetNames.has(name)) continue;
      if (body && cachedMorphs === cachedDriven)
        cachedMorphs = cachedDriven.slice();
      cachedMorphs[idx] = value;
    }
    morphRevision = poseRevision;
  }

  /** Bones, morph weights and separate parts never read the posed body. */
  function bodyPositions(): Float64Array {
    ensureMorphs();
    if (bodyRevision === poseRevision) return positionBuffer!;
    positionBuffer ??= new Float64Array(
      (
        readPreparedMeshBuffers(prepared.bodyMesh)?.positions ??
        prepared.bodyMesh.positions
      ).length,
    );
    if (body) {
      contact ??= body();
      contact.project(
        cachedBones,
        positionBuffer,
        cachedDriven,
        cachedPlaced.helpers,
        cachedMorphs,
      );
    } else {
      skinInto ??= AutoMovieGeometrySkinning.prepareSkinMeshInto(
        viewPreparedMesh(prepared.bodyMesh),
        prepared.restBones,
        helpers,
      );
      skinInto(cachedBones, positionBuffer, cachedMorphs, cachedPlaced.helpers);
    }
    bodyRevision = poseRevision;
    return positionBuffer;
  }

  function validateExpressions(
    weights: Readonly<Record<string, number>>,
    pose: IAutoMoviePose,
  ): string | null {
    let active: boolean = false;
    for (const [name, value] of Object.entries(weights)) {
      if (!Number.isFinite(value))
        return `expression weight "${name}" is not finite`;
      if (value !== 0 && !supportsHumanJawChannel(prepared.jaw, name))
        return `expression weight "${name}" requires registered jaw guidance`;
      if (value !== 0 && prepared.jaw.type !== "chord" &&
          (name === "jawLeft" ||
            name === "jawRight" ||
            name === "jawForward" ||
            name === "jawOpen")) {
        if (active) return "No registered combined jaw trajectory";
        active = true;
      }
      if (
        !AutoMovieGeometryArkitChannels.has(name as AutoMovieArkitChannel) &&
        !targetIndexByName.has(name)
      )
        return `expression weight "${name}" names neither an ARKit channel nor a morph target`;
      if (drivenTargetNames.has(name))
        return `target "${name}" is pose-driven and cannot be overridden as an expression`;
    }
    if (active && pose.joints.some((joint: IAutoMovieJointPose): boolean =>
      joint.bone === "jaw" && Boolean(joint.flexion || joint.abduction || joint.twist)))
      return "No registered combined jaw trajectory";
    return null;
  }

  function refuseUpdate(
    reason: string,
    path: string,
    value: unknown,
    expected: string,
  ): IAutoMovieHumanSkinInstanceUpdateResult {
    return {
      ...humanResultFailure(
        reason,
        path,
        value,
        expected,
        "mesh",
      ),
      value: { revision: poseRevision },
    };
  }

  function commitState(
    nextPose: IAutoMoviePose,
    nextExpressions: Record<string, number>,
  ): IAutoMovieHumanSkinInstanceUpdateResult {
    if (disposed)
      return refuseUpdate("instance has been disposed", "$instance.disposed", disposed, "an active skin instance");
    const poseError: string | null = validatePoseAdmission(
      nextPose,
      prepared.skeleton.id,
      bonesByName,
    );
    if (poseError !== null)
      return refuseUpdate(poseError, "$input.pose", nextPose, "a pose admitted by the prepared skeleton");
    const helperError: string | null = validateHelperAdmission(nextPose);
    if (helperError !== null)
      return refuseUpdate(helperError, "$input.pose.helpers", nextPose.helpers, "helper poses admitted by the prepared skeleton");
    const exprError: string | null = validateExpressions(
      nextExpressions,
      nextPose,
    );
    if (exprError !== null)
      return refuseUpdate(exprError, "$input.expressionWeights", nextExpressions, "admitted expression weights");
    // The patch merge and snapshot reader already own the weight record.
    if (nextPose !== currentPose) currentPose = clonePose(nextPose);
    expressionWeights = nextExpressions;
    poseRevision += 1;
    poseUpdates += 1;
    return { success: true, value: { revision: poseRevision } };
  }

  /** The helper articulation's admission, through the engine's pose check. */
  function validateHelperAdmission(pose: IAutoMoviePose): string | null {
    if ((pose.helpers?.length ?? 0) === 0) return null;
    const result: IAutoMovieConstraintValidation =
      AutoMovieCoreValidation.validatePoseResult(
        {
          skeleton: pose.skeleton,
          root: null,
          joints: [],
          helpers: pose.helpers!,
        },
        prepared.skeleton,
      );
    if (result.success) return null;
    const first: IAutoMovieConstraintError = result.errors[0]!;
    return `${first.path}: expected ${first.expected}`;
  }

  return {
    get prepared(): IAutoMovieHumanPreparedSkin {
      return prepared;
    },
    get poseRevision(): number {
      return poseRevision;
    },
    get disposed(): boolean {
      return disposed;
    },
    get stats(): IAutoMovieHumanSkinInstanceStats {
      return {
        poseUpdates,
        anatomyGenerations: 0,
        bindPreparations: 0,
      };
    },
    snapshot(): IAutoMovieHumanSkinInstanceSnapshot {
      assertAlive();
      return {
        revision: poseRevision,
        pose: clonePose(currentPose),
        expressionWeights: { ...expressionWeights },
      };
    },
    applyPose(pose: IAutoMoviePose): IAutoMovieHumanSkinInstanceUpdateResult {
      return commitState(pose, expressionWeights);
    },
    patch(
      patch: IAutoMovieHumanSkinInstancePatch,
    ): IAutoMovieHumanSkinInstanceUpdateResult {
      if (disposed)
        return refuseUpdate("instance has been disposed", "$instance.disposed", disposed, "an active skin instance");
      const nextPose: IAutoMoviePose = patch.root === undefined &&
        patch.compression === undefined && patch.helpers === undefined && patch.joints === undefined
        ? currentPose
        : { ...currentPose };
      if (patch.root !== undefined) nextPose.root = patch.root;
      if (patch.compression !== undefined)
        nextPose.compression = patch.compression;
      if (patch.helpers !== undefined) {
        const merged: Map<AutoMovieSkinHelperBone, IAutoMovieHelperPose> =
          new Map(
            (nextPose.helpers ?? []).map(
              (h: IAutoMovieHelperPose): [
                AutoMovieSkinHelperBone,
                IAutoMovieHelperPose,
              ] => [h.bone, h],
            ),
          );
        const patchSeen: Set<AutoMovieSkinHelperBone> = new Set();
        for (const h of patch.helpers) {
          if (patchSeen.has(h.bone))
            return refuseUpdate(`patch duplicates helper "${h.bone}"`, "$input.helpers", h.bone, "one edit per helper");
          patchSeen.add(h.bone);
          merged.set(h.bone, h);
        }
        nextPose.helpers = [...merged.values()];
      }
      if (patch.joints !== undefined) {
        const merged: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(
          nextPose.joints.map(
            (j: IAutoMovieJointPose): [
              AutoMovieHumanoidBone,
              IAutoMovieJointPose,
            ] => [j.bone, j],
          ),
        );
        const patchSeen: Set<AutoMovieHumanoidBone> = new Set();
        for (const j of patch.joints) {
          if (patchSeen.has(j.bone))
            return refuseUpdate(`patch duplicates joint "${j.bone}"`, "$input.joints", j.bone, "one edit per joint");
          patchSeen.add(j.bone);
          merged.set(j.bone, j);
        }
        nextPose.joints = [...merged.values()];
      }
      const nextExpressions: Record<string, number> =
        patch.expressionWeights === undefined
          ? expressionWeights
          : { ...expressionWeights, ...patch.expressionWeights };
      return commitState(nextPose, nextExpressions);
    },
    restore(
      snapshot: IAutoMovieHumanSkinInstanceSnapshot,
    ): IAutoMovieHumanSkinInstanceUpdateResult {
      return commitState(snapshot.pose, { ...snapshot.expressionWeights });
    },
    positions: bodyPositions,
    partPositions(name: string): Float64Array {
      ensureEvaluated();
      let part: IPosedPart | undefined = parts.get(name);
      if (part === undefined) {
        part = preparePart(name);
        parts.set(name, part);
      }
      if (part.revision !== poseRevision) {
        part.pose(part.buffer);
        part.revision = poseRevision;
      }
      return part.buffer;
    },
    resolvedBones(): readonly IAutoMovieResolvedBone[] {
      ensureEvaluated();
      return cachedBones;
    },
    morphWeights(): readonly (number | undefined)[] {
      ensureMorphs();
      return cachedMorphs;
    },
    skinPoint(point: IAutoMovieHumanSkinPoint): IAutoMovieVector3 {
      // The skin draws the triangle flat between its posed corners.
      const posed: Float64Array = bodyPositions();
      const out: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (let k: number = 0; k < 3; ++k) {
        const v: number = point.vertices[k]!;
        const w: number = point.weights[k]!;
        out.x += w * posed[3 * v]!;
        out.y += w * posed[3 * v + 1]!;
        out.z += w * posed[3 * v + 2]!;
      }
      return out;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      contact = undefined;
      parts.clear();
      resolvedWeights.clear();
      positionBuffer = null;
      skinInto = undefined;
      cachedDriven = [];
      cachedBones = [];
      cachedMorphs = [];
    },
  };
}

/** An eye or mouth part's posed positions, cached per pose revision. */
interface IPosedPart {
  /** The pose revision `buffer` holds, or -1 before the first read. */
  revision: number;

  /** The posed positions, `[x, y, z, ...]` in the body's frame, metres. */
  buffer: Float64Array;

  /** Write the part's positions under the evaluated pose. */
  pose: (out: Float64Array) => void;
}

function clonePose(pose: IAutoMoviePose): IAutoMoviePose {
  return {
    skeleton: pose.skeleton,
    root:
      pose.root === null
        ? null
        : {
            translation: { ...pose.root.translation },
            rotation: { ...pose.root.rotation },
            scale: { ...pose.root.scale },
          },
    joints: pose.joints.map(
      (j: IAutoMovieJointPose): IAutoMovieJointPose => ({
        bone: j.bone,
        flexion: j.flexion,
        abduction: j.abduction,
        twist: j.twist,
      }),
    ),
    ...(pose.compression === undefined ? {} : { compression: pose.compression }),
    ...(pose.helpers === undefined
      ? {}
      : { helpers: pose.helpers.map(cloneHelperPose) }),
  };
}

function cloneHelperPose(pose: IAutoMovieHelperPose): IAutoMovieHelperPose {
  return {
    bone: pose.bone,
    flexion: pose.flexion,
    abduction: pose.abduction,
    twist: pose.twist,
    ...(pose.scale === undefined
      ? {}
      : { scale: pose.scale === null ? null : { ...pose.scale } }),
    ...(pose.translation === undefined
      ? {}
      : {
          translation:
            pose.translation === null ? null : { ...pose.translation },
        }),
  };
}

function isFiniteNumber(value: number | null | undefined): boolean {
  return value === null || value === undefined || Number.isFinite(value);
}

function validatePoseAdmission(
  pose: IAutoMoviePose,
  skeletonId: string,
  bonesByName: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieBone>,
): string | null {
  if (pose.skeleton !== skeletonId)
    return `pose targets skeleton "${pose.skeleton}", expected "${skeletonId}"`;
  if (pose.root !== null) {
    const t: IAutoMovieVector3 = pose.root.translation;
    const r: IAutoMovieQuaternion = pose.root.rotation;
    const s: IAutoMovieVector3 = pose.root.scale;
    if (
      !Number.isFinite(t.x) ||
      !Number.isFinite(t.y) ||
      !Number.isFinite(t.z) ||
      !Number.isFinite(r.x) ||
      !Number.isFinite(r.y) ||
      !Number.isFinite(r.z) ||
      !Number.isFinite(r.w) ||
      !Number.isFinite(s.x) ||
      !Number.isFinite(s.y) ||
      !Number.isFinite(s.z)
    )
      return "pose root contains non-finite transform components";
    const norm: number = Math.hypot(r.x, r.y, r.z, r.w);
    if (norm < 1e-6) return "pose root rotation has zero norm";
  }
  const seen: Set<AutoMovieHumanoidBone> = new Set();
  for (const joint of pose.joints) {
    const bone: IAutoMovieBone | undefined = bonesByName.get(joint.bone);
    if (bone === undefined)
      return `pose references unknown bone "${joint.bone}"`;
    if (seen.has(joint.bone)) return `pose duplicates joint "${joint.bone}"`;
    seen.add(joint.bone);
    if (
      !isFiniteNumber(joint.flexion) ||
      !isFiniteNumber(joint.abduction) ||
      !isFiniteNumber(joint.twist)
    )
      return `pose joint "${joint.bone}" has non-finite angle`;
    const rom: IAutoMovieBone["constraint"] = bone.constraint;
    if (rom !== null) {
      if (
        joint.flexion !== null &&
        rom.flexion !== null &&
        (joint.flexion < rom.flexion.min - 1e-6 ||
          joint.flexion > rom.flexion.max + 1e-6)
      )
        return `joint "${joint.bone}" flexion ${joint.flexion} is outside [${rom.flexion.min}, ${rom.flexion.max}]`;
      if (
        joint.abduction !== null &&
        rom.abduction !== null &&
        (joint.abduction < rom.abduction.min - 1e-6 ||
          joint.abduction > rom.abduction.max + 1e-6)
      )
        return `joint "${joint.bone}" abduction ${joint.abduction} is outside [${rom.abduction.min}, ${rom.abduction.max}]`;
      if (
        joint.twist !== null &&
        rom.twist !== null &&
        (joint.twist < rom.twist.min - 1e-6 ||
          joint.twist > rom.twist.max + 1e-6)
      )
        return `joint "${joint.bone}" twist ${joint.twist} is outside [${rom.twist.min}, ${rom.twist.max}]`;
    }
  }
  return null;
}

function mulQuat(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function invQuat(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}
