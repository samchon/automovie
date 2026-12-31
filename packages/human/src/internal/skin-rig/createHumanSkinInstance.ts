import {
  AutoMovieGeometrySkinning,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigPoseOperations,
  type AutoMovieGeometryImplicitSkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieHumanSkinPoint,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";
import { identifyHumanBodyRows } from "./identifyHumanBodyRows";
import { nameHumanSkinMiss } from "./nameHumanSkinMiss";
import { prepareAdmitHumanSkinPose } from "./prepareAdmitHumanSkinPose";

/**
 * Create an independent mutable pose instance backed by an immutable prepared
 * realistic Human shape.
 *
 * The rig of the skin takes the pose as any other rig does: it settles the
 * values, places the links and weighs the shapes, and these drive the body and
 * its parts. What of a pose is drawn, `prepareAdmitHumanSkinPose` tells. The
 * snapshot keeps the pose as asked.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the allocation at first
 * use
 * @param prepared The skin.
 * @param body The projection of the body. Without it the body is skinned alone.
 * @param strained The projection of each part whose strain is met, by its name.
 */
export function createHumanSkinInstance(
  prepared: IAutoMovieHumanPreparedSkin,
  body: (() => AutoMovieGeometryImplicitSkinning.IMeshPlacement) | undefined,
  strained?: ReadonlyMap<string, () => AutoMovieGeometryImplicitSkinning.IMeshPlacement>,
  solveBody: () => IAutoMovieMesh = () => identifyHumanBodyRows(
    prepared.bodyMesh,
  ),
): IAutoMovieHumanSkinInstance {
  const { bodyMesh, restBones } = prepared;
  const poser: AutoMovieGeometryRigPoseOperations.IPreparedRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(
    prepared.model.rig!,
  );
  const { admit, keyOf } = prepareAdmitHumanSkinPose(poser, bodyMesh.targets ?? []);
  let weighBody: IWeighShapes | undefined;
  let skinInto: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> | undefined;
  let contact: AutoMovieGeometryImplicitSkinning.IMeshPlacement | undefined;
  let disposed: boolean = false;
  let poseRevision: number = 0;
  let currentPose: IAutoMovieRigPose = STILL;
  let place: () => AutoMovieGeometryRigPoseOperations.IPosedRig = () => poser.rest;

  // Reading a new revision makes its misses visible. Only changed pose
  // inputs invalidate the evaluation and the contact solution.
  let generation = 0;
  let projected = -1;
  let projection: Float64Array | undefined;
  let cachedRevision: number = -1;
  let cachedPosed: AutoMovieGeometryRigPoseOperations.IPosedRig = poser.rest;
  let boneRevision: number = -1;
  let cachedBones: readonly IAutoMovieResolvedBone[] = restBones;
  let morphRevision: number = -1;
  let bodyRevision: number = -1;
  let bodyMiss: AutoMovieGeometryImplicitSkinning.IMiss | undefined;
  let cachedMorphs: IShapeWeights = { driven: [], all: [] };
  let positionBuffer: Float64Array | null = null;
  // A bone-only caller needs no part buffers or copies of the weights of a part. Allocate
  // the reader on first use, as three.js does for the bone texture.
  const parts: Map<string, IPosedPart> = new Map();

  function preparePart(name: string): IPosedPart {
    const eye = prepared.eyeMeshes.find((item) => item.name === name);
    if (eye !== undefined) {
      const index: number = restBones.findIndex(
        ({ bone }) => bone === eye.bone,
      );
      const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
        restBones[index]!.worldRotation,
      );
      const local: ArrayLike<number> = eye.mesh.positions;
      return {
        revision: -1,
        buffer: new Float64Array(local.length),
        pose: (out: Float64Array): undefined => {
          // The globe rides its bone rigidly, carried from the bone's rest
          // frame to its posed frame about the rest origin.
          const { worldPosition: at, worldRotation }: IAutoMovieResolvedBone = cachedBones[index]!;
          const { x: qx, y: qy, z: qz, w: qw }: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(worldRotation, inverse),
          );
          const xx: number = qx * qx;
          const yy: number = qy * qy;
          const zz: number = qz * qz;
          const xy: number = qx * qy;
          const xz: number = qx * qz;
          const yz: number = qy * qz;
          const wx: number = qw * qx;
          const wy: number = qw * qy;
          const wz: number = qw * qz;
          const r0: number = 1 - 2 * (yy + zz);
          const r1: number = 2 * (xy - wz);
          const r2: number = 2 * (xz + wy);
          const r3: number = 2 * (xy + wz);
          const r4: number = 1 - 2 * (xx + zz);
          const r5: number = 2 * (yz - wx);
          const r6: number = 2 * (xz - wy);
          const r7: number = 2 * (yz + wx);
          const r8: number = 1 - 2 * (xx + yy);
          const ax: number = at.x;
          const ay: number = at.y;
          const az: number = at.z;
          for (let v: number = 0; v < local.length; v += 3) {
            const lx: number = local[v]!;
            const ly: number = local[v + 1]!;
            const lz: number = local[v + 2]!;
            out[v] = ax + r0 * lx + r1 * ly + r2 * lz;
            out[v + 1] = ay + r3 * lx + r4 * ly + r5 * lz;
            out[v + 2] = az + r6 * lx + r7 * ly + r8 * lz;
          }
        },
      };
    }

    const mesh: IAutoMovieMesh | undefined = prepared.mouthMeshes.find(
      (item) => item.name === name,
    )?.mesh;
    if (mesh === undefined)
      throw new Error(
        `IAutoMovieHumanSkinInstance.partPositions: no eye or mouth part "${name}"`,
      );
    const placement: AutoMovieGeometryImplicitSkinning.IMeshPlacement | undefined =
      strained?.get(name)?.();
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> | undefined =
      placement
        ? undefined
        : AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, restBones);
    const weigh: IWeighShapes = prepareWeighShapes(
      mesh.targets ?? [],
      poser,
      placement !== undefined,
    );
    return {
      revision: -1,
      buffer: new Float64Array(mesh.positions.length),
      pose: (
        out: Float64Array,
      ): AutoMovieGeometryImplicitSkinning.IMiss | undefined => {
        const { driven, all }: IShapeWeights = weigh(cachedPosed);
        if (placement) return placement.project(cachedBones, out, driven, all);
        skin!(cachedBones, out, all);
        return undefined;
      },
    };
  }

  function assertAlive(): void {
    if (disposed)
      throw new Error("IAutoMovieHumanSkinInstance has been disposed");
  }

  function ensureEvaluated(): void {
    assertAlive();
    if (cachedRevision === generation) return;
    // Recomputing follower twists from the bind rotations introduces a small
    // nonzero angle on a return to rest, even though no driver moved.
    cachedPosed = currentPose.root === null && currentPose.values.length === 0 ? poser.rest : place();
    cachedRevision = generation;
  }

  function ensureBones(): void {
    ensureEvaluated();
    if (boneRevision === generation) return;
    cachedBones = AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, cachedPosed.frames);
    boneRevision = generation;
  }

  function ensureMorphs(): void {
    ensureEvaluated();
    if (morphRevision === generation) return;
    weighBody ??= prepareWeighShapes(bodyMesh.targets ?? [], poser, body !== undefined);
    cachedMorphs = weighBody(cachedPosed);
    morphRevision = generation;
  }

  // An attached branch can move without disturbing any joint of the skin.
  // Include the drivers of folds even if the palette gives them no weight.
  let bodyFrames: number[] | undefined;
  function atBind(): boolean {
    if (cachedPosed === poser.rest) return true;
    if (!bodyFrames) {
      const skin = bodyMesh.skin!;
      const links = new Set(skin.joints);
      for (const fold of skin.correctives?.folds ?? [])
        for (const { bone, parent } of fold.swings) {
          links.add(bone);
          links.add(parent);
        }
      bodyFrames = [];
      for (const [i, { id }] of poser.rig.links.entries())
        if (links.has(id)) bodyFrames.push(7 * i);
    }
    for (const start of bodyFrames)
      for (let i = start; i < start + 7; ++i)
        if (cachedPosed.frames[i] !== poser.rest.frames[i]) return false;
    return true;
  }

  /** Bones, morph weights and separate parts never read the posed body. */
  function bodyPositions(): Float64Array {
    ensureMorphs();
    if (bodyRevision === poseRevision) return positionBuffer!;
    positionBuffer ??= new Float64Array(bodyMesh.positions.length);
    const { driven, all }: IShapeWeights = cachedMorphs;
    // A weighted sum of identical rest positions can lose the last bit.
    // Still project contact and strain and honour nonzero default shapes.
    if (!body && all.every((weight) => weight === 0) && atBind()) {
      positionBuffer.set(bodyMesh.positions);
    } else if (body) {
      ensureBones();
      contact ??= body();
      // A caller can edit its returned buffer. Keep the contact solution
      // private so an equivalent restore also undoes such edits.
      projection ??= new Float64Array(positionBuffer.length);
      if (projected !== generation) {
        bodyMiss = contact.project(cachedBones, projection, driven, all);
        projected = generation;
      }
      positionBuffer.set(projection);
    } else {
      ensureBones();
      skinInto ??=
        AutoMovieGeometrySkinning.prepareSkinMeshInto(solveBody(), restBones);
      skinInto(cachedBones, positionBuffer, all);
    }
    bodyRevision = poseRevision;
    return positionBuffer;
  }

  function commitPose(
    pose: IAutoMovieRigPose,
  ): IAutoMovieHumanSkinInstanceUpdateResult {
    if (disposed)
      return {
        ...humanResultFailure(
          "instance has been disposed",
          "$instance.disposed",
          disposed,
          "an active skin instance",
          "mesh",
        ),
        value: { revision: poseRevision },
      };
    const { place: next, warnings } = admit(pose);
    if (!samePose(currentPose, pose)) ++generation;
    currentPose = clonePose(pose);
    place = next;
    poseRevision += 1;
    return {
      success: true,
      value: { revision: poseRevision },
      ...(warnings.length && { warnings }),
    };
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
    snapshot(): IAutoMovieHumanSkinInstanceSnapshot {
      assertAlive();
      return { revision: poseRevision, pose: clonePose(currentPose) };
    },
    applyPose: commitPose,
    patch(
      { root = currentPose.root, values = [] }: IAutoMovieHumanSkinInstancePatch,
    ): IAutoMovieHumanSkinInstanceUpdateResult {
      const given: ReadonlySet<number | string> = new Set(values.map((
        { coordinate },
      ) => keyOf(coordinate)));
      return commitPose({
        root,
        values: [
          ...currentPose.values.filter(({ coordinate }) => !given.has(keyOf(coordinate))),
          ...values,
        ],
      });
    },
    restore(
      snapshot: IAutoMovieHumanSkinInstanceSnapshot,
    ): IAutoMovieHumanSkinInstanceUpdateResult {
      return commitPose(snapshot.pose);
    },
    positions: bodyPositions,
    partPositions(name: string): Float64Array {
      assertAlive();
      let part: IPosedPart | undefined = parts.get(name);
      if (part === undefined) {
        part = preparePart(name);
        parts.set(name, part);
      }
      if (part.revision !== poseRevision) {
        ensureBones();
        part.miss = part.pose(part.buffer);
        part.revision = poseRevision;
      }
      return part.buffer;
    },
    missed(): readonly IAutoMovieGeometryError[] {
      assertAlive();
      const findings: IAutoMovieGeometryError[] = [];
      if (bodyMiss && bodyRevision === poseRevision)
        findings.push(nameHumanSkinMiss("body", bodyMiss));
      for (const [name, { miss, revision }] of parts)
        if (miss && revision === poseRevision)
          findings.push(nameHumanSkinMiss(name, miss));
      return findings;
    },
    resolvedBones(): readonly IAutoMovieResolvedBone[] {
      ensureBones();
      return cachedBones;
    },
    valueOf(coordinate: IAutoMovieRigCoordinate): number | null {
      assertAlive();
      const reader = poser.valueOf(coordinate);
      if (!reader) return null;
      ensureEvaluated();
      return reader(cachedPosed);
    },
    morphWeights(): readonly number[] {
      ensureMorphs();
      return cachedMorphs.all;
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
      positionBuffer = null;
      projection = undefined;
      weighBody = undefined;
      skinInto = undefined;
      currentPose = STILL;
      place = () => poser.rest;
      cachedPosed = poser.rest;
      cachedBones = [];
      cachedMorphs = { driven: [], all: [] };
    },
  };
}

const STILL: IAutoMovieRigPose = { root: null, values: [] };

/** Preserve spelling and order, including duplicate or rejected inputs. */
function samePose(a: IAutoMovieRigPose, b: IAutoMovieRigPose): boolean {
  if (a.values.length !== b.values.length) return false;
  if (a.root !== b.root) {
    if (!a.root || !b.root) return false;
    for (const axis of ["x", "y", "z"] as const)
      if (!Object.is(a.root.position[axis], b.root.position[axis]) ||
        !Object.is(a.root.rotation[axis], b.root.rotation[axis])) return false;
    if (!Object.is(a.root.rotation.w, b.root.rotation.w)) return false;
  }
  return a.values.every(({ coordinate, value }, i) => {
    const other = b.values[i]!;
    return coordinate.of === other.coordinate.of && coordinate.axis === other.coordinate.axis &&
      Object.is(value, other.value);
  });
}

/** The weights of the shapes of one mesh in one pose. */
interface IShapeWeights {
  /** Those that the pose drives. The strain of the skin is solved with them alone. */
  readonly driven: readonly (number | undefined)[];

  /** Those of every shape, with which contact is met. */
  readonly all: readonly number[];
}

type IWeighShapes = (posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => IShapeWeights;

function prepareWeighShapes(
  targets: readonly IAutoMovieMeshMorphTarget[],
  poser: AutoMovieGeometryRigPoseOperations.IRigPoser,
  projecting: boolean,
): IWeighShapes {
  const weigh: ReturnType<typeof AutoMovieGeometryRigPoseOperations.prepareShapeWeights> = AutoMovieGeometryRigPoseOperations.prepareShapeWeights(
    targets,
    poser,
  );
  const driven: readonly boolean[] | undefined =
    projecting ? targets.map(({ weight }) => weight !== undefined) : undefined;
  return (posed) => {
    const all: readonly number[] = weigh(posed);
    return {
      all,
      driven: driven
        ? all.map((weight, i) => driven[i] ? weight : undefined)
        : [],
    };
  };
}

/** An eye or mouth part's posed positions, cached per pose revision. */
interface IPosedPart {
  /** The pose revision `buffer` holds, or -1 before the first read. */
  revision: number;

  /** The posed positions, `[x, y, z, ...]` in the body's frame, metres. */
  buffer: Float64Array;

  /** What the part did not meet of its strain at `revision`. */
  miss?: AutoMovieGeometryImplicitSkinning.IMiss | undefined;

  /** Write the part's positions under the evaluated pose and return what they do not meet. */
  pose: (
    out: Float64Array,
  ) => AutoMovieGeometryImplicitSkinning.IMiss | undefined;
}

/** Own the pose that a caller may go on changing. */
function clonePose({ root, values }: IAutoMovieRigPose): IAutoMovieRigPose {
  return {
    root: root && { position: { ...root.position }, rotation: { ...root.rotation } },
    values: values.map(({ coordinate, value }) => ({
      coordinate: { ...coordinate },
      value,
    })),
  };
}
