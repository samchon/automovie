import {
  AutoMovieEngineArkitChannels,
  AutoMovieEngineImplicitSkinning,
  AutoMovieEngineKinematics,
  AutoMovieEngineSkinning,
  AutoMovieEngineValidation,
} from "@automovie/engine";
import type {
  AutoMovieArkitChannel,
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  AutoMovieViseme,
  IAutoMovieBone,
  IAutoMovieExpression,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieHumanSkinInstanceStats,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieJointPose,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkinRollHelper,
  IAutoMovieTransform,
  IAutoMovieValidation,
  IAutoMovieVector3,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

/** A joint's world frame. */
interface IFrame {
  rotation: IAutoMovieQuaternion;
  position: IAutoMovieVector3;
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

/**
 * Create an independent mutable pose instance backed by an immutable prepared
 * realistic Human shape.
 *
 * The instance places its pose as `AutoMovieRenderPlayer` does: each ARKit
 * channel of `expressionWeights` moves the joints the model binds to it by its
 * weight clamped to `[0, 1]`, the skeleton's helpers add the shares of the
 * bones they follow, and the placed pose drives the skin, its correctives and
 * the helper frames. A channel also drives the morph target of its name.
 *
 * A `viseme_<name>` weight is that viseme speaking: it drives its target and
 * moves the joints the model's visemes bind (`IAutoMovieModel.visemeJoints`),
 * which the visemes take over from their channels by the speaking share, as
 * the player resolves a line's visemes.
 */
export function createHumanSkinInstance(
  prepared: IAutoMovieHumanPreparedSkin,
): IAutoMovieHumanSkinInstance {
  const bonesByName: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    prepared.skeleton.bones.map(
      (b: IAutoMovieBone): [AutoMovieHumanoidBone, IAutoMovieBone] => [
        b.bone,
        b,
      ],
    ),
  );
  const resolvePose = AutoMovieEngineKinematics.prepareResolvePose(
    prepared.skeleton,
    prepared.jointAxes,
    prepared.restFrames,
  );
  const helpers: readonly IAutoMovieHelperBone[] =
    prepared.skeleton.helpers ?? [];
  const skinInto = AutoMovieEngineSkinning.prepareSkinMeshInto(
    prepared.bodyMesh,
    prepared.restBones,
    helpers,
  );
  const contact =
    prepared.bodyMesh.contact === undefined
      ? null
      : AutoMovieEngineImplicitSkinning.prepareMeshContact(
          prepared.bodyMesh,
          prepared.restBones,
          helpers,
          prepared.jointAxes,
        );
  const bindings: readonly IAutoMovieExpressionJoint[] =
    prepared.model.expressionJoints ?? [];
  const visemeBindings: readonly IAutoMovieVisemeJoint[] =
    prepared.model.visemeJoints ?? [];
  const resolveJoints = AutoMovieEngineKinematics.prepareResolveExpressionJoints(
    prepared.skeleton,
    bindings,
    visemeBindings,
  );
  // The weights the visemes set over the expression's, per pose revision.
  let visemeWeights: ReadonlyMap<string, number> = new Map();
  const follow = AutoMovieEngineKinematics.prepareResolveHelperFollow(
    prepared.skeleton,
  );
  const helperLocals = AutoMovieEngineSkinning.prepareHelperLocals(helpers);
  const targets: readonly IAutoMovieMeshMorphTarget[] =
    prepared.bodyMesh.targets ?? [];
  const readDrivenMorphs =
    AutoMovieEngineSkinning.prepareMorphTargetWeights(targets);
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
      .filter((t) => t.driver !== undefined && t.driver !== null)
      .map((t) => t.name),
  );
  const restByBone: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    prepared.restBones.map(
      (b: IAutoMovieResolvedBone): [
        AutoMovieHumanoidBone,
        IAutoMovieResolvedBone,
      ] => [b.bone, b],
    ),
  );
  const restHelperFrames: ReadonlyMap<AutoMovieSkinHelperBone, IFrame> =
    chainHelperFrames(
      helpers,
      helperLocals({}),
      (bone: AutoMovieHumanoidBone): IFrame => frameOf(restByBone.get(bone)!),
    );
  const helpersByName: Map<string, IAutoMovieSkinRollHelper> = new Map(
    (prepared.bodyMesh.skin?.rollHelpers ?? []).map(
      (h: IAutoMovieSkinRollHelper): [string, IAutoMovieSkinRollHelper] => [
        h.name,
        h,
      ],
    ),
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
  let cachedHelperFrames: ReadonlyMap<AutoMovieSkinHelperBone, IFrame> | null =
    null;
  let cachedBones: readonly IAutoMovieResolvedBone[] = prepared.restBones;
  let cachedMorphs: (number | undefined)[] = readDrivenMorphs(currentPose);
  let positionBuffer: Float64Array | null = new Float64Array(
    prepared.bodyMesh.positions.length,
  );
  const parts: Map<string, IPosedPart> = new Map([
    ...prepared.eyeMeshes.map((eye): [string, IPosedPart] => {
      const rest: IAutoMovieResolvedBone = restByBone.get(eye.bone)!;
      return [
        eye.name,
        {
          revision: -1,
          buffer: new Float64Array(eye.mesh.positions.length),
          pose: (out: Float64Array): void => {
            // The globe rides its bone rigidly, carried from the bone's rest
            // frame to its posed frame about the rest origin.
            const posed: IAutoMovieResolvedBone = cachedBones.find(
              (b: IAutoMovieResolvedBone): boolean => b.bone === eye.bone,
            )!;
            const turn: IAutoMovieQuaternion = mulQuat(
              posed.worldRotation,
              invQuat(rest.worldRotation),
            );
            const local: readonly number[] = eye.mesh.positions;
            for (let v: number = 0; v < local.length; v += 3) {
              const p: IAutoMovieVector3 = rotatePoint(turn, {
                x: local[v]!,
                y: local[v + 1]!,
                z: local[v + 2]!,
              });
              out[v] = posed.worldPosition.x + p.x;
              out[v + 1] = posed.worldPosition.y + p.y;
              out[v + 2] = posed.worldPosition.z + p.z;
            }
          },
        },
      ];
    }),
    ...prepared.mouthMeshes.map((part): [string, IPosedPart] => {
      const skin = AutoMovieEngineSkinning.prepareSkinMeshInto(
        part.mesh,
        prepared.restBones,
        helpers,
        prepared.jointAxes,
      );
      const partTargets: readonly IAutoMovieMeshMorphTarget[] =
        part.mesh.targets ?? [];
      const readPartMorphs =
        AutoMovieEngineSkinning.prepareMorphTargetWeights(partTargets);
      return [
        part.name,
        {
          revision: -1,
          buffer: new Float64Array(part.mesh.positions.length),
          pose: (out: Float64Array): void => {
            const morphs: (number | undefined)[] = readPartMorphs(cachedPlaced);
            partTargets.forEach(
              (target: IAutoMovieMeshMorphTarget, index: number): void => {
                const value: number | undefined =
                  visemeWeights.get(target.name) ?? expressionWeights[target.name];
                if (value !== undefined)
                  morphs[index] =
                    AutoMovieEngineKinematics.clampExpressionWeight(value);
              },
            );
            skin(cachedBones, out, morphs, cachedPlaced.helpers);
          },
        },
      ];
    }),
  ]);

  function assertAlive(): void {
    if (disposed)
      throw new Error("IAutoMovieHumanSkinInstance has been disposed");
  }

  function ensureEvaluated(): void {
    assertAlive();
    if (cachedRevision === poseRevision) return;
    const expression: IAutoMovieExpression = {
      preset: "neutral",
      intensity: 0,
      blendshapes: Object.entries(expressionWeights)
        .filter(([name]) => AutoMovieEngineArkitChannels.has(name as AutoMovieArkitChannel))
        .map(([name, weight]) => ({ channel: name as AutoMovieArkitChannel, weight })),
    };
    // A `viseme_<name>` weight is that viseme speaking, as a dialogue line's
    // visemes reach the player.
    const visemes: IAutoMovieHumanVisemeWeights = {};
    for (const [name, weight] of Object.entries(expressionWeights))
      if (name.startsWith("viseme_"))
        visemes[name.slice("viseme_".length) as AutoMovieViseme] = weight;
    cachedPlaced = follow(
      resolveJoints({ pose: currentPose, expression }, visemes).pose,
    );
    cachedHelperFrames = null;
    cachedBones = resolvePose(cachedPlaced);
    visemeWeights =
      visemeBindings.length === 0
        ? new Map()
        : AutoMovieEngineKinematics.visemeExpressionWeights(
            AutoMovieEngineKinematics.expressionChannelWeights(expression),
            visemes,
            bindings,
            visemeBindings,
          );
    const driven: (number | undefined)[] = readDrivenMorphs(cachedPlaced);
    for (const [name, value] of Object.entries(expressionWeights)) {
      const idx: number | undefined = targetIndexByName.get(name);
      if (idx !== undefined)
        driven[idx] = AutoMovieEngineKinematics.clampExpressionWeight(value);
    }
    for (const [name, value] of visemeWeights) {
      const idx: number | undefined = targetIndexByName.get(name);
      if (idx !== undefined && !drivenTargetNames.has(name)) driven[idx] = value;
    }
    cachedMorphs = driven;
    skinInto(cachedBones, positionBuffer!, cachedMorphs, cachedPlaced.helpers);
    // The multi-joint contacts move the skinned vertices onto their creases,
    // as render skins the same displacement from rest.
    if (contact !== null) {
      const { vertices, shifts } = contact(cachedBones, positionBuffer!, cachedPlaced.helpers);
      vertices.forEach((v: number, at: number): void => {
        for (let k: number = 0; k < 3; ++k)
          positionBuffer![3 * v + k] = positionBuffer![3 * v + k]! + shifts[3 * at + k]!;
      });
    }
    cachedRevision = poseRevision;
  }

  /** The posed helper frames of the evaluated pose, chained once per revision. */
  function posedHelperFrames(
    posedByBone: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): ReadonlyMap<AutoMovieSkinHelperBone, IFrame> {
    cachedHelperFrames ??= chainHelperFrames(
      helpers,
      helperLocals(cachedPlaced),
      (bone: AutoMovieHumanoidBone): IFrame => frameOf(posedByBone.get(bone)!),
    );
    return cachedHelperFrames;
  }

  function validateExpressions(
    weights: Readonly<Record<string, number>>,
  ): string | null {
    for (const [name, value] of Object.entries(weights)) {
      if (!Number.isFinite(value))
        return `expression weight "${name}" is not finite`;
      if (
        !AutoMovieEngineArkitChannels.has(name as AutoMovieArkitChannel) &&
        !targetIndexByName.has(name)
      )
        return `expression weight "${name}" names neither an ARKit channel nor a morph target`;
      if (drivenTargetNames.has(name))
        return `target "${name}" is pose-driven and cannot be overridden as an expression`;
    }
    return null;
  }

  function commitState(
    nextPose: IAutoMoviePose,
    nextExpressions: Record<string, number>,
  ): IAutoMovieHumanSkinInstanceUpdateResult {
    if (disposed)
      return {
        success: false,
        reason: "instance has been disposed",
        revision: poseRevision,
      };
    const poseError: string | null = validatePoseAdmission(
      nextPose,
      prepared.skeleton.id,
      bonesByName,
    );
    if (poseError !== null)
      return { success: false, reason: poseError, revision: poseRevision };
    const helperError: string | null = validateHelperAdmission(nextPose);
    if (helperError !== null)
      return { success: false, reason: helperError, revision: poseRevision };
    const exprError: string | null = validateExpressions(nextExpressions);
    if (exprError !== null)
      return { success: false, reason: exprError, revision: poseRevision };
    currentPose = clonePose(nextPose);
    expressionWeights = { ...nextExpressions };
    poseRevision += 1;
    poseUpdates += 1;
    return { success: true, revision: poseRevision };
  }

  /** The helper articulation's admission, through the engine's pose check. */
  function validateHelperAdmission(pose: IAutoMoviePose): string | null {
    if ((pose.helpers?.length ?? 0) === 0) return null;
    const result: IAutoMovieValidation =
      AutoMovieEngineValidation.validatePoseResult(
        {
          skeleton: pose.skeleton,
          root: null,
          joints: [],
          helpers: pose.helpers!,
        },
        prepared.skeleton,
      );
    if (result.success) return null;
    const first = result.violations[0]!;
    return `${first.path}: expected ${first.expected}`;
  }

  function resolveJointRigidTransform(
    joint: AutoMovieSkinJoint,
    posedByBone: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): { rotation: IAutoMovieQuaternion; translation: IAutoMovieVector3 } {
    const restHelper: IFrame | undefined = restHelperFrames.get(
      joint as AutoMovieSkinHelperBone,
    );
    if (restHelper !== undefined)
      return rigidMotion(
        restHelper,
        posedHelperFrames(posedByBone).get(joint as AutoMovieSkinHelperBone)!,
      );
    const helper: IAutoMovieSkinRollHelper | undefined =
      helpersByName.get(joint);
    if (helper !== undefined) {
      const pRest = restByBone.get(helper.parent)!;
      const sRest = restByBone.get(helper.source)!;
      const pPosed = posedByBone.get(helper.parent)!;
      const sPosed = posedByBone.get(helper.source)!;
      const restOff = rotatePoint(pRest.worldRotation, helper.rest.translation);
      const restPos: IAutoMovieVector3 = {
        x: pRest.worldPosition.x + restOff.x,
        y: pRest.worldPosition.y + restOff.y,
        z: pRest.worldPosition.z + restOff.z,
      };
      const restRot = mulQuat(pRest.worldRotation, helper.rest.rotation);
      const localRot = AutoMovieEngineSkinning.resolveRollHelperRotation(
        sRest.localRotation,
        sPosed.localRotation,
        helper,
      );
      const posedOff = rotatePoint(
        pPosed.worldRotation,
        helper.rest.translation,
      );
      const posedPos: IAutoMovieVector3 = {
        x: pPosed.worldPosition.x + posedOff.x,
        y: pPosed.worldPosition.y + posedOff.y,
        z: pPosed.worldPosition.z + posedOff.z,
      };
      const posedRot = mulQuat(pPosed.worldRotation, localRot);
      const rotation = mulQuat(posedRot, invQuat(restRot));
      const turned = rotatePoint(rotation, restPos);
      return {
        rotation,
        translation: {
          x: posedPos.x - turned.x,
          y: posedPos.y - turned.y,
          z: posedPos.z - turned.z,
        },
      };
    }
    const bone = joint as AutoMovieHumanoidBone;
    return rigidMotion(
      frameOf(restByBone.get(bone)!),
      frameOf(posedByBone.get(bone)!),
    );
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
        return {
          success: false,
          reason: "instance has been disposed",
          revision: poseRevision,
        };
      const nextPose: IAutoMoviePose = clonePose(currentPose);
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
            return {
              success: false,
              reason: `patch duplicates helper "${h.bone}"`,
              revision: poseRevision,
            };
          patchSeen.add(h.bone);
          merged.set(h.bone, cloneHelperPose(h));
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
            return {
              success: false,
              reason: `patch duplicates joint "${j.bone}"`,
              revision: poseRevision,
            };
          patchSeen.add(j.bone);
          merged.set(j.bone, { ...j });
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
    positions(): Float64Array {
      ensureEvaluated();
      return positionBuffer!;
    },
    partPositions(name: string): Float64Array {
      ensureEvaluated();
      const part: IPosedPart | undefined = parts.get(name);
      if (part === undefined)
        throw new Error(
          `IAutoMovieHumanSkinInstance.partPositions: no eye or mouth part "${name}"`,
        );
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
      ensureEvaluated();
      return cachedMorphs;
    },
    skinPoint(
      coord: IAutoMovieHumanMaterialCoordinate,
      restPoint: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      ensureEvaluated();
      const binding: IAutoMovieHumanSkinWeightBinding =
        prepared.evaluateWeight(coord);
      const posedByBone: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        new Map(
          cachedBones.map(
            (b: IAutoMovieResolvedBone): [
              AutoMovieHumanoidBone,
              IAutoMovieResolvedBone,
            ] => [b.bone, b],
          ),
        );
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      let total: number = 0;
      for (let k: number = 0; k < 4; ++k) {
        const w: number = binding.weights[k]!;
        if (w === 0) continue;
        const t = resolveJointRigidTransform(binding.joints[k]!, posedByBone);
        const moved = rotatePoint(t.rotation, restPoint);
        x += w * (moved.x + t.translation.x);
        y += w * (moved.y + t.translation.y);
        z += w * (moved.z + t.translation.z);
        total += w;
      }
      const inv: number = total > 0 ? 1 / total : 1;
      return { x: x * inv, y: y * inv, z: z * inv };
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      positionBuffer = null;
      cachedBones = [];
      cachedMorphs = [];
    },
  };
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
    ...(pose.translation === undefined
      ? {}
      : {
          translation:
            pose.translation === null ? null : { ...pose.translation },
        }),
  };
}

function frameOf(bone: IAutoMovieResolvedBone): IFrame {
  return { rotation: bone.worldRotation, position: bone.worldPosition };
}

/**
 * Chain the helpers' world frames from their local frames, each under its
 * parent bone's frame or an earlier helper's.
 */
function chainHelperFrames(
  helpers: readonly IAutoMovieHelperBone[],
  locals: readonly Pick<IAutoMovieTransform, "translation" | "rotation">[],
  boneFrame: (bone: AutoMovieHumanoidBone) => IFrame,
): Map<AutoMovieSkinHelperBone, IFrame> {
  const frames: Map<AutoMovieSkinHelperBone, IFrame> = new Map();
  helpers.forEach((helper: IAutoMovieHelperBone, index: number): void => {
    const parent: IFrame =
      frames.get(helper.parent as AutoMovieSkinHelperBone) ??
      boneFrame(helper.parent as AutoMovieHumanoidBone);
    const local = locals[index]!;
    const offset: IAutoMovieVector3 = rotatePoint(
      parent.rotation,
      local.translation,
    );
    frames.set(helper.bone, {
      rotation: mulQuat(parent.rotation, local.rotation),
      position: {
        x: parent.position.x + offset.x,
        y: parent.position.y + offset.y,
        z: parent.position.z + offset.z,
      },
    });
  });
  return frames;
}

/** The rigid motion carrying a joint's rest frame onto its posed frame. */
function rigidMotion(
  rest: IFrame,
  posed: IFrame,
): { rotation: IAutoMovieQuaternion; translation: IAutoMovieVector3 } {
  const rotation: IAutoMovieQuaternion = mulQuat(
    posed.rotation,
    invQuat(rest.rotation),
  );
  const turned: IAutoMovieVector3 = rotatePoint(rotation, rest.position);
  return {
    rotation,
    translation: {
      x: posed.position.x - turned.x,
      y: posed.position.y - turned.y,
      z: posed.position.z - turned.z,
    },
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
    const t = pose.root.translation;
    const r = pose.root.rotation;
    const s = pose.root.scale;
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
    const rom = bone.constraint;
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

function rotatePoint(q: IAutoMovieQuaternion, p: IAutoMovieVector3): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * p.z - q.z * p.y);
  const ty: number = 2 * (q.z * p.x - q.x * p.z);
  const tz: number = 2 * (q.x * p.y - q.y * p.x);
  return {
    x: p.x + q.w * tx + (q.y * tz - q.z * ty),
    y: p.y + q.w * ty + (q.z * tx - q.x * tz),
    z: p.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

function mulQuat(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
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
