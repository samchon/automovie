import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../AutoMovieEngineDefaultJointAxes";
import type { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";
import { AutoMovieEngineSkeletonRootParent } from "../AutoMovieEngineSkeletonRootParent";
import { PoseResolutionSnapshot } from "./PoseResolutionSnapshot";
import { composePoseFrames } from "./composePoseFrames";
import { indexSkeletonTopology } from "./indexSkeletonTopology";
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";
import { preparePoseJointResolution } from "./preparePoseJointResolution";
import type { preparePoseReading } from "./preparePoseReading";
import { preparePoseResolutionState } from "./preparePoseResolutionState";
import { preparePoseTupleScan } from "./preparePoseTupleScan";
import { skeletonJointAxes } from "./skeletonJointAxes";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * Snapshot a rig's static FK prerequisites once, then resolve changing poses
 * through operation-owned dependency rows. Rest translations and rotations,
 * axis precedence, clinical bases, affine frames and the reachable parent order
 * are copied here; later edits to the source rig/tables do not change this
 * snapshot. Reprepare explicitly to adopt such edits.
 *
 * Every authored joint is admitted in its original order, even an overwritten,
 * unreachable or undemanded record. Joint records are values: a record is not
 * edited after the rig admitted it, and a changed articulation is a new record
 * (a pose's list of records may change; the rig keeps no list). The rig reads a
 * record it already admitted as the value it admitted, without reading its
 * coordinates again, so a pose made of another's records (a limb's reduced
 * pose, a fit merged back) costs a lookup a shared record. A requested set
 * limits returned bones and the computed ancestor closure, preserving the full
 * walk's relative order. Omission returns all reachable bones. Root and rest
 * scale remain ignored. Root placement keeps the ordinary parent-first
 * arithmetic; root-null reads reuse the independent root-relative frames. Every
 * output is fresh plain data. prepareBones snapshots fixed output
 * membership/order once. preparePose actually admits a fixed source/root once,
 * then accepts complete appended edit lists; absent edits restore that source.
 * Neither companion stores a pose identity, target answer or query-result
 * history.
 */
export namespace prepareSkeletonPoseResolution {
  /*
   * Prepare reusable forward-kinematics readers for a fixed skeleton.
   */
  export function run(
    skeleton: IAutoMovieSkeleton,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(skeleton),
  ): prepareSkeletonPoseResolution.IRig {
    return bindSnapshot(snapshotRig(skeleton, jointAxes, restFrames, topology));
  }

  /*
   * Explicit immutable rig snapshot and its fresh-output demand resolver.
   */

  /*
   * Admit a complete source/root without computing unused output frames, only
   * through this factory's original own-data map callable. Unknown, copied,
   * proxied, inherited or replaced readers decline without invoking a
   * method/getter. A supported call performs the real ordered admission; its
   * failures propagate and no source-validity flag/result is retained.
   * Parameter rig: Genuine fixed rig whose original resolveMap data method is still
   * installed.
   * Parameter pose: Current complete source, with ordinary clinical degrees and
   * root placement.
   * Parameter operation: Same-operation dependency rows, when supplied.
   * Returns: Whether actual factory admission ran; false requires the
   * consumer's ordinary reader fallback.
   *
   * Private factory registration and an equal own data-property value prove the
   * exact map whose complete admission precedes sparse output demand. An
   * empty name set omits unused FK frames while retaining every joint/root
   * check. No boolean, structural match or frozen wrapper proves admission.
   *
   * One weak lookup and descriptor check precede unchanged O(J) admission;
   * unknown readers decline in constant work. Every supported call reads its
   * current source; matching fixed-source consumers own completion reuse and
   * raw fallback. The weak registration retains only the original callable;
   * descriptor/empty-set temporaries end with this call, without a source
   * verdict, result history, strong registry, handle or task. Speedup is
   * unmeasured.
   */
  export function admitSource(
    rig: IRig,
    pose: IAutoMoviePose,
    operation?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >,
  ): boolean {
    return PreparedSkeletonRig.admit(rig, pose, operation);
  }

  /*
   * Root construction after tuple staging
   * (`IAutoMovieSkeletonPoseResolution.ITupleRead`).
   */
  export type ITupleRead = IAutoMovieSkeletonPoseResolution.ITupleRead;

  /*
   * Staged tuple reader (`IAutoMovieSkeletonPoseResolution.ITupleReader`).
   */
  export type ITupleReader = IAutoMovieSkeletonPoseResolution.ITupleReader;

  /*
   * Return fresh geometric rest frames only from this owner's genuine rig.
   * Private weak provenance resolves the actual immutable rooted nodes,
   * independently of public method replacement. Unknown structural rigs throw
   * before any method is invoked. No external rest map or skeleton pairing is
   * accepted. The original root-null, no-joint/no-scale FK produces lazy rest
   * once and shares it with ordinary neutral reads, preserving all arithmetic
   * grouping. Each O(B) output copy is fresh; private rows live with the rig,
   * without an operation key, pose, authored callback, output history or strong
   * registry.
   */
  export function rest(rig: IRig): IAutoMovieResolvedBone[] {
    return PreparedSkeletonRig.rest(rig);
  }

  /*
   * Immutable prepared FK of one fixed rig
   * (`IAutoMovieSkeletonPoseResolution.IRig`).
   */
  export type IRig = IAutoMovieSkeletonPoseResolution.IRig;

  /*
   * One pose as this rig admitted it
   * (`IAutoMovieSkeletonPoseResolution.IReading`).
   */
  export type IReading = IAutoMovieSkeletonPoseResolution.IReading;

  /*
   * A rig's fixed requested-bone snapshot
   * (`IAutoMovieSkeletonPoseResolution.IBoneDemand`).
   */
  export type IBoneDemand = IAutoMovieSkeletonPoseResolution.IBoneDemand;
}

/*
 * The immutable node representation shared with the dynamic FK owner.
 */
type INode = preparePoseResolutionState.INode;

/*
 * Raw immutable clinical inputs with one shared successful basis admission.
 */
type IConvention = preparePoseResolutionState.IConvention;

/*
 * Owned static values cross into runtime binding without their source scope.
 */
interface ISnapshot {
  /*
   * Copied rooted rest graph; no source bone records remain.
   */
  nodes: readonly INode[];

  /*
   * Actual copied name-to-node lookup.
   */
  indices: ReadonlyMap<AutoMovieHumanoidBone, number>;

  /*
   * Copied clinical prerequisites, admitted lazily at actual use.
   */
  conventions: ReadonlyMap<string, IConvention>;

  /*
   * Copied ordinary default clinical convention.
   */
  fallback: IConvention;

  /*
   * Public frozen raw-axis snapshot used by same-rig IK.
   */
  axes: Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>>;
}

/*
 * Copy source prerequisites before any long-lived runtime closure is created.
 */
function snapshotRig(
  skeleton: IAutoMovieSkeleton,
  jointAxes:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
    | undefined,
  restFrames:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    | undefined,
  topology: IAutoMovieSkeletonTopology,
): ISnapshot {
  const conventions: Map<string, IConvention> = new Map();
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxes(skeleton, jointAxes);
  const fallbackAxes: IAutoMovieJointAxes = PoseResolutionSnapshot.axes(
    AutoMovieEngineDefaultJointAxes,
  );
  const fallback: IConvention =
    preparePoseJointResolution.convention(fallbackAxes);
  const copiedAxes: Map<string, IAutoMovieJointAxes> = new Map();
  for (const [name, basis] of PoseResolutionSnapshot.entries(axes))
    copiedAxes.set(name, PoseResolutionSnapshot.axes(basis));
  const copiedFrames: Map<string, IAutoMovieRestFrame> = new Map();
  for (const [name, frame] of PoseResolutionSnapshot.entries(restFrames))
    copiedFrames.set(name, PoseResolutionSnapshot.frame(frame));
  for (const [name, basis] of copiedAxes)
    conventions.set(
      name,
      preparePoseJointResolution.convention(basis, copiedFrames.get(name)),
    );
  for (const [name, frame] of copiedFrames)
    if (!copiedAxes.has(name))
      conventions.set(
        name,
        preparePoseJointResolution.convention(fallbackAxes, frame),
      );
  // Depth-first pre-order: a bone, then its whole subtree, then its next
  // sibling. The rows stay parent first, and each subtree is the contiguous
  // interval [index, index + span) the FK state invalidates when a row in it
  // changes. The order is also what readings expose as row indices.
  const nodes: INode[] = [];
  const indices: Map<AutoMovieHumanoidBone, number> = new Map();
  function append(bone: IAutoMovieBone, parent: number): void {
    const index: number = nodes.length;
    indices.set(bone.bone, index);
    nodes.push({
      name: bone.bone,
      parent,
      span: 1,
      translation: AutoMovieEngineVector3.copy(bone.rest.translation),
      rotation: AutoMovieEngineQuaternion.copy(bone.rest.rotation),
    });
    const children: readonly IAutoMovieBone[] | undefined =
      topology.childrenByParent.get(bone.bone);
    if (children !== undefined)
      for (const child of children) append(child, index);
    nodes[index]!.span = nodes.length - index;
  }
  const roots: readonly IAutoMovieBone[] | undefined =
    topology.childrenByParent.get(AutoMovieEngineSkeletonRootParent);
  if (roots !== undefined) for (const root of roots) append(root, -1);
  const preparedAxes: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  > = Object.fromEntries(
    Array.from(
      conventions,
      ([name, convention]: [string, IConvention]): [
        string,
        IAutoMovieJointAxes,
      ] => [name, convention.axes],
    ),
  );
  return { nodes, indices, conventions, fallback, axes: preparedAxes };
}

/*
 * Runtime readers can reach only copied metadata, never the input-reading
 * scope.
 */
function bindSnapshot(snapshot: ISnapshot): prepareSkeletonPoseResolution.IRig {
  return new PreparedSkeletonRig(snapshot);
}

class PreparedSkeletonRig implements prepareSkeletonPoseResolution.IRig {
  readonly #snapshot: ISnapshot;
  readonly #shared: preparePoseResolutionState.IReader;
  readonly #readings: WeakMap<
    prepareSkeletonPoseResolution.IReading,
    preparePoseReading.IReading
  > = new WeakMap();
  readonly #originalResolveMap: prepareSkeletonPoseResolution.IRig["resolveMap"];
  #lent: boolean = false;

  public readonly jointAxes: ISnapshot["axes"];

  public constructor(snapshot: ISnapshot) {
    this.#snapshot = snapshot;
    this.#shared = preparePoseResolutionState(
      snapshot.nodes,
      snapshot.indices,
      snapshot.conventions,
      snapshot.fallback,
    );
    this.jointAxes = snapshot.axes;
    this.#originalResolveMap = this.resolveMap;
  }

  public static admit(
    rig: prepareSkeletonPoseResolution.IRig,
    pose: IAutoMoviePose,
    operation?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >,
  ): boolean {
    if (
      !PreparedSkeletonRig.owns(rig) ||
      Object.getOwnPropertyDescriptor(rig, "resolveMap")?.value !==
        rig.#originalResolveMap
    )
      return false;
    rig.#originalResolveMap(pose, operation, new Set<AutoMovieHumanoidBone>());
    return true;
  }

  private static owns(
    rig: prepareSkeletonPoseResolution.IRig,
  ): rig is PreparedSkeletonRig {
    // A caller may supply its own IRig; only an Engine snapshot carries state.
    return #snapshot in rig;
  }

  public static rest(
    rig: prepareSkeletonPoseResolution.IRig,
  ): IAutoMovieResolvedBone[] {
    if (!PreparedSkeletonRig.owns(rig))
      throw new Error("Expected an engine-prepared skeleton rig");
    const source: IAutoMoviePose = { skeleton: "", root: null, joints: [] };
    return rig.lend(
      undefined,
      (reader: preparePoseResolutionState.IReader): IAutoMovieResolvedBone[] =>
        reader.resolve(source),
    );
  }

  public readonly joint = (
    joint: IAutoMovieJointPose,
    operation?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >,
  ): IAutoMovieQuaternion =>
    this.lend(
      operation,
      (reader: preparePoseResolutionState.IReader): IAutoMovieQuaternion =>
        reader.joint(joint),
    );

  public readonly prepareTuples = (
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
  ): prepareSkeletonPoseResolution.ITupleReader => {
    const { indices, nodes }: ISnapshot = this.#snapshot;
    const demand: readonly number[] | undefined =
      requested === undefined
        ? undefined
        : preparePoseBoneDemand(indices, nodes.length, requested);
    const ancestors: ReadonlySet<AutoMovieHumanoidBone> | undefined =
      demand === undefined ? undefined : tupleAncestors(nodes, demand);
    return (
      joints: preparePoseTupleScan.IJoints,
    ): prepareSkeletonPoseResolution.ITupleRead => {
      const scan: preparePoseTupleScan.IScan = preparePoseTupleScan(
        joints,
        ancestors,
      );
      return (
        pose: Omit<IAutoMoviePose, "joints">,
        operation?: ReturnType<
          typeof AutoMovieEngineKinematics.preparePoseResolution
        >,
      ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
        this.lend(
          operation,
          (
            reader: preparePoseResolutionState.IReader,
          ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
            reader.resolveTuples(scan, pose, demand),
        );
    };
  };

  public readonly preparePose = (
    pose: IAutoMoviePose,
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
    operation?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >,
  ): preparePoseResolutionState.IOverlayReader =>
    this.lend(
      operation,
      (
        reader: preparePoseResolutionState.IReader,
      ): preparePoseResolutionState.IOverlayReader =>
        reader.preparePose(pose, requested),
    );

  public readonly prepareBones = (
    requested: ReadonlySet<AutoMovieHumanoidBone>,
  ): prepareSkeletonPoseResolution.IBoneDemand => {
    const { indices, nodes }: ISnapshot = this.#snapshot;
    const demand: readonly number[] = preparePoseBoneDemand(
      indices,
      nodes.length,
      requested,
    );
    const names: ReadonlySet<AutoMovieHumanoidBone> = new Set(requested);
    return {
      resolve: (
        pose: IAutoMoviePose,
        operation?: ReturnType<
          typeof AutoMovieEngineKinematics.preparePoseResolution
        >,
      ): IAutoMovieResolvedBone[] =>
        this.lend(
          operation,
          (
            reader: preparePoseResolutionState.IReader,
          ): IAutoMovieResolvedBone[] =>
            reader.resolve(pose, undefined, demand),
        ),
      map: (
        pose: IAutoMoviePose,
        operation?: ReturnType<
          typeof AutoMovieEngineKinematics.preparePoseResolution
        >,
      ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
        this.lend(
          operation,
          (
            reader: preparePoseResolutionState.IReader,
          ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
            reader.resolveMap(pose, undefined, demand),
        ),
      read: (
        reading: prepareSkeletonPoseResolution.IReading,
      ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> => {
        const source: preparePoseReading.IReading | undefined =
          this.#readings.get(reading);
        if (source === undefined)
          throw new Error("The prepared bone demand needs its own rig reading");
        return source(names);
      },
    };
  };

  public readonly read = (
    pose: IAutoMoviePose,
    operation?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >,
  ): prepareSkeletonPoseResolution.IReading => {
    const read: preparePoseReading.IReading = this.lend(
      operation,
      (
        reader: preparePoseResolutionState.IReader,
      ): preparePoseReading.IReading => reader.read(pose),
    );
    // The frame reads take a row of the reading's own frames, which never
    // change once composed.
    function row(index: number): number {
      if (index < 0 || index >= read.names.length)
        throw new RangeError(`A reading has no bone row ${index}`);
      return index;
    }
    const reading: prepareSkeletonPoseResolution.IReading = {
      map: (
        requested?: ReadonlySet<AutoMovieHumanoidBone>,
      ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> => read(requested),
      index: (bone: AutoMovieHumanoidBone): number =>
        read.indices.get(bone) ?? -1,
      position: (index: number, into: IAutoMovieVector3): IAutoMovieVector3 => {
        const at: number = 3 * row(index);
        const position: Float64Array = read.frames().position;
        into.x = position[at]!;
        into.y = position[at + 1]!;
        into.z = position[at + 2]!;
        return into;
      },
      rotation: (
        index: number,
        into: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => {
        const at: number = 4 * row(index);
        const rotation: Float64Array = read.frames().rotation;
        into.x = rotation[at]!;
        into.y = rotation[at + 1]!;
        into.z = rotation[at + 2]!;
        into.w = rotation[at + 3]!;
        return into;
      },
      bone: (index: number): IAutoMovieResolvedBone =>
        composePoseFrames.bone(read.names, read.frames(), row(index)),
    };
    this.#readings.set(reading, read);
    return reading;
  };

  public readonly resolveMap = (
    pose: IAutoMoviePose,
    operation?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >,
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
    this.lend(
      operation,
      (
        reader: preparePoseResolutionState.IReader,
      ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
        reader.resolveMap(pose, requested),
    );

  public readonly resolve = (
    pose: IAutoMoviePose,
    operation?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >,
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
  ): IAutoMovieResolvedBone[] => {
    return this.lend(
      operation,
      (reader: preparePoseResolutionState.IReader): IAutoMovieResolvedBone[] =>
        reader.resolve(pose, requested),
    );
  };

  // Reentrant source getters use isolated scratch. The outer borrow is
  // returned even when admission or a caller-supplied getter throws.
  private lend<T>(
    _operation:
      | ReturnType<typeof AutoMovieEngineKinematics.preparePoseResolution>
      | undefined,
    run: (reader: preparePoseResolutionState.IReader) => T,
  ): T {
    if (this.#lent) {
      const { nodes, indices, conventions, fallback }: ISnapshot =
        this.#snapshot;
      return run(
        preparePoseResolutionState(nodes, indices, conventions, fallback),
      );
    }
    this.#lent = true;
    try {
      return run(this.#shared);
    } finally {
      this.#lent = false;
    }
  }
}

/*
 * Actual fixed outputs determine exactly which authored articulations can
 * affect them.
 */
function tupleAncestors(
  nodes: readonly INode[],
  demand: readonly number[],
): ReadonlySet<AutoMovieHumanoidBone> {
  const names: Set<AutoMovieHumanoidBone> = new Set();
  for (const output of demand) {
    let index: number = output;
    while (index >= 0) {
      const node: INode = nodes[index]!;
      if (names.has(node.name)) break;
      names.add(node.name);
      index = node.parent;
    }
  }
  return names;
}
