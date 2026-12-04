import {
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieAttachJob,
  type IAutoMovieAttachment,
  type IAutoMovieCoupleObjects,
  type IAutoMovieSkeletonPoseResolution,
  type IAutoMovieStagedSet,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineSkeletonPose } from "../kinematics/AutoMovieEngineSkeletonPose";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineBeat } from "./AutoMovieEngineBeat";
import type { AutoMovieEngineFilmTypes } from "./AutoMovieEngineFilmTypes";
import type { ICoupleContext } from "../internal/shot-coupling/ICoupleContext";
import { IDENTITY_OFFSET } from "../internal/shot-coupling/IDENTITY_OFFSET";
import type { ParentPath } from "../internal/shot-coupling/ParentPath";
import { bakeAttachFollows } from "../internal/shot-coupling/bakeAttachFollows";
import { bakeMountFollow } from "../internal/shot-coupling/bakeMountFollow";
import { childrenOf } from "../internal/shot-coupling/childrenOf";

/** Attach and couple objects to their parents over a shot. */
export namespace AutoMovieEngineCoupling {
  /**
   * Bake the `attachTo` verb into the child object's follow clip, the per-frame
   * realisation of a rigid coupling to a parent's bone (a sword in a hand, a
   * prop on a saddle). The child is not a rig, so, like a projectile, it moves
   * by a node clip of translation and rotation tracks, not a pose motion.
   *
   * Each sample resolves the parent's posed skeleton at that instant through
   * {@link resolveAttachment}, which runs the parent's FK, to compose the
   * child's bone-local offset into the parent's model space, then composes that
   * onto the parent's world frame: its staged placement, or, when the parent
   * itself rides a coupling this shot, its ridden frame from
   * `parentTransformAt`:
   *
   * - `translation = parentPos + parentRot · childLocal.translation`
   * - `rotation = parentRot ∘ childLocal.rotation`
   *
   * The parent's scale is not applied, which matches the renderer for the
   * unit-scale actors staging places. Pass the same `jointAxes` the renderer
   * poses the parent with (`AutoMovieEngineHumanoidJointAxes`), plus the same
   * `restFrames` when parent clips are authored in clinical space, or the child
   * follows a bone where the renderer does not draw it. A parent with no motion
   * holds its rest pose.
   *
   * The clip is shot-local: N = max(1, round(duration × fps)) equal intervals
   * give N + 1 keys including both ends of [start, start + duration], with
   * duration set to `shotDuration`, the same convention as `cameraMotion`. Read
   * alone through `sampleClip` it clamps to the child's first frame before
   * `start`; playback reads it through `sampleClipSequence`, where it writes
   * nothing before `start` and holds its last frame after the coupling ends.
   * The clip id is `attach:<child>`; a caller baking several couplings of one
   * child suffixes repeats. Throws a `RangeError` for nonpositive duration or
   * fps, or an unsafe rounded interval count that cannot support an advancing
   * indexed loop. This representability gate is not a workload cap; callers
   * still own feasible memory use and representable distinct key times.
   */
  export function compileAttach(
    props: AutoMovieEngineFilmTypes.ICompileAttachProps,
  ): IAutoMovieClip {
    const fps: number = props.fps ?? 30;
    // `performShot` rejects a zero-span coupling before it reaches here; this
    // precondition, the one `projectileTrajectory` enforces, keeps any other
    // caller from baking duplicate key times.
    if (props.duration <= 0)
      throw new RangeError(
        `attach follow duration must be > 0 seconds, but was ${props.duration}`,
      );
    // A rate that is not positive would bake no key (NaN), one key
    // pair (zero or negative), or never stop sampling (infinity).
    if (fps <= 0)
      throw new RangeError(`attach follow fps must be > 0, but was ${fps}`);
    const count: number = Math.max(1, Math.round(props.duration * fps));
    // Both endpoints are emitted, so the key count itself must be exact.
    if (count >= Number.MAX_SAFE_INTEGER)
      throw new RangeError(
        "attach follow key count exceeds the safe integer range",
      );
    const attachment: IAutoMovieAttachment = {
      parentBone: props.bone,
      offset:
        props.offset === undefined
          ? IDENTITY_OFFSET
          : AutoMovieEngineTransform.of(
              props.offset.position,
              props.offset.rotation,
            ),
    };
    const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand | undefined =
      props.poseResolution?.prepareBones([props.bone]);
    const boneAt: (pose: IAutoMoviePose) => IAutoMovieTransform =
      AutoMovieEngineSkeletonPose.prepareResolveAttachment(
        props.parentSkeleton,
        attachment,
        props.jointAxes,
        props.restFrames,
        demand,
      );
    const parentMotion: IAutoMovieMotion | undefined = props.parentMotion;
    const parentPoseAt: ((t: number) => IAutoMoviePose) | undefined =
      parentMotion === undefined
        ? undefined
        : AutoMovieEngineMotionSampling.prepareSamplePose(parentMotion);
    const restBone: IAutoMovieTransform | null =
      parentMotion === undefined
        ? boneAt({ skeleton: props.parentSkeleton.id, root: null, joints: [] })
        : null;

    const times: number[] = [];
    const pos: number[] = [];
    const rot: number[] = [];
    for (let i: number = 0; i <= count; ++i) {
      const t: number = props.start + (i / count) * props.duration;
      const local: IAutoMovieTransform =
        restBone ??
        boneAt(parentPoseAt!(t));
      const parentWorld: IAutoMovieTransform =
        props.parentTransformAt?.(t) ?? props.parentTransform;
      const worldPos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        parentWorld.translation,
        AutoMovieEngineQuaternion.rotateVector(
          parentWorld.rotation,
          local.translation,
        ),
      );
      const worldRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        parentWorld.rotation,
        local.rotation,
      );
      times.push(t);
      pos.push(worldPos.x, worldPos.y, worldPos.z);
      rot.push(worldRot.x, worldRot.y, worldRot.z, worldRot.w);
    }
    return {
      id: `attach:${props.child}`,
      name: null,
      duration: props.shotDuration,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: props.child, path: "translation" },
          times,
          values: pos,
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node: props.child, path: "rotation" },
          times,
          values: rot,
          interpolation: "linear",
        },
      ],
    };
  }

  /**
   * Bake the object couplings a shot carries, the per-beat `attachTo` handoffs
   * and the persistent staged `mounts`, into follow clips once the
   * parents' poses have compiled.
   *
   * `attachTo`, already validated by `performShot`'s action scan, rides the
   * child on the parent's bone in scene space and emits the grab, attach,
   * detach and release {@link handoffEvents}. Each staged mount descends through
   * the same baker, {@link compileAttach}, spanning the whole shot, so a rider
   * rides every beat without re-issuing `attachTo`; an explicit `attachTo` for
   * the same child this shot replaces its mount, and a mount emits no handoff
   * events because it is standing scene state. A mount's parent rig and bone
   * are validated here, since staging placed the parent without skeletons, and
   * returned as violations.
   *
   * Couplings chain: a parent that is itself a coupled child this shot,
   * such as a rider mounted on an animal and carrying a pole, is baked first,
   * and its riders compose onto its baked frame per sample through any depth.
   * That frame is read from all of the parent's baked clips through
   * {@link prepareBakedTransformFromClipsAt}, the channel authority playback uses, so
   * before the parent's first coupling starts its riders follow its staged
   * placement and across a handoff they follow whichever coupling is in effect.
   * A coupling cycle has no world composition, so its members are reported in
   * one violation and never baked.
   *
   * Returns the baked clips in bake order, parents before riders, with a
   * child's attach clips in start order and repeats suffixed
   * `attach:<child>:2`, ...; the handoff events; and the violations.
   */
  export function coupleObjects(
    props: AutoMovieEngineFilmTypes.ICoupleObjectsProps,
  ): IAutoMovieCoupleObjects.IResult {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const claimed: string[] = props.attachments.flatMap(
      (job: IAutoMovieAttachJob): string[] => childrenOf(job.action),
    );
    const mounts: IAutoMovieStagedSet.IMount[] = props.mounts.filter(
      (mount: IAutoMovieStagedSet.IMount): boolean => !claimed.includes(mount.node),
    );

    // The shot's coupling graph: coupled child -> the parents it rides. A
    // claimed child's mount was filtered above, so its edge is absent.
    const entries: ICoupling[] = [];
    function entryOf(node: string): ICoupling | undefined {
      return entries.find((entry: ICoupling): boolean => entry.node === node);
    }
    function addEdge(child: string, parent: string): void {
      let entry: ICoupling | undefined = entryOf(child);
      if (entry === undefined) {
        entry = {
          node: child,
          parents: [],
          active: undefined,
          visited: false,
          baked: undefined,
          jobs: undefined,
          mount: undefined,
        };
        entries.push(entry);
      }
      if (!entry.parents.includes(parent)) entry.parents.push(parent);
    }
    for (const job of props.attachments)
      for (const child of childrenOf(job.action))
        addEdge(child, job.action.parent);
    for (const mount of mounts) addEdge(mount.node, mount.binding.parent);

    // Cycle gate and bake order (#1140): walk each child up its parent edges. A
    // cycle is reported whole and its members are never baked; the post-order
    // visits every coupled parent before its riders.
    const order: ICoupling[] = [];
    const cyclic: string[] = [];
    const stack: string[] = [];
    function visit(entry: ICoupling): void {
      if (entry.visited) return;
      if (entry.active !== undefined) {
        const cycle: string[] = stack.slice(entry.active);
        for (const member of cycle) cyclic.push(member);
        out.push(
          "type",
          "$input",
          `object couplings form a cycle (${[...cycle, entry.node].join(" → ")}); a coupling chain must end on a parent that rides nothing`,
          cycle,
        );
        return;
      }
      // A cycle return leaves that frame's entry unmarked, so the post-order add
      // is unconditional.
      entry.active = stack.length;
      stack.push(entry.node);
      for (const parent of entry.parents) {
        const next: ICoupling | undefined = entryOf(parent);
        if (next !== undefined) visit(next);
      }
      stack.pop();
      entry.active = undefined;
      entry.visited = true;
      order.push(entry);
    }
    for (const entry of entries) visit(entry);

    const clips: IAutoMovieClip[] = [];
    const context: ICoupleContext = {
      nodes: props.scene.nodes,
      motions: props.motions,
      skeleton: props.skeleton,
      jointAxes: props.jointAxes,
      restFrames: props.restFrames,
      prepareRig: props.prepareRig,
      duration: props.duration,
      // A parent with no baked follow of its own stands on its staged placement
      // all shot, the static path; one with baked follows reads them the way
      // playback does and stands staged wherever none is in effect yet.
      parentPathOf: (parent: string): ParentPath | undefined => {
        const baked: IAutoMovieClip[] | undefined = entryOf(parent)?.baked;
        return baked === undefined
          ? undefined
          : AutoMovieEngineBeat.prepareBakedTransformFromClipsAt(baked, parent);
      },
      keep: (child: string, clip: IAutoMovieClip): void => {
        const entry: ICoupling = entryOf(child)!;
        if (entry.baked === undefined) entry.baked = [];
        entry.baked.push(clip);
        clips.push(clip);
      },
    };
    for (const job of props.attachments)
      for (const child of childrenOf(job.action)) {
        const entry: ICoupling = entryOf(child)!;
        if (entry.jobs === undefined) entry.jobs = [];
        entry.jobs.push(job);
      }
    for (const mount of mounts) entryOf(mount.node)!.mount = mount;

    const events: IAutoMovieInteractionEvent[] = [];
    for (const entry of order) {
      if (cyclic.includes(entry.node)) continue; // unresolvable; the violation stands
      if (entry.jobs !== undefined)
        bakeAttachFollows(entry.node, entry.jobs, context, events);
      else bakeMountFollow(entry.mount!, context, out);
    }
    return { clips, events, violations: out.items };
  }
}

/*
 * One coupled child of the shot's coupling graph: the parents it rides, the
 * cycle walk's state and the follows baked for it.
 */
interface ICoupling {
  node: string;
  parents: string[];

  /*
   * Where the cycle walk stands on its stack, while it is on it.
   */
  active: number | undefined;
  visited: boolean;

  /*
   * The clips baked as driving the child, once any is.
   */
  baked: IAutoMovieClip[] | undefined;

  /*
   * The attach jobs that couple the child, when any does.
   */
  jobs: IAutoMovieAttachJob[] | undefined;

  /*
   * The staged mount that couples the child, when it has one.
   */
  mount: IAutoMovieStagedSet.IMount | undefined;
}
