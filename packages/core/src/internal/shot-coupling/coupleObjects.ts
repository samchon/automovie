import {
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
  type IAutoMovieAttachJob,
  type IAutoMovieCoupleObjects,
  type IAutoMovieMotion,
  type IAutoMovieStagedSet,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import type { AutoMovieCoreFilmTypes } from "../../film/composition/AutoMovieCoreFilmTypes";
import { prepareBakedTransformFromClipsAt } from "../beat-snapshot/prepareBakedTransformFromClipsAt";
import { prepareSamplePose } from "../keyframes/motionSampling";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import type { ICoupleContext } from "./ICoupleContext";
import type { ICoupling } from "./ICoupling";
import type { ParentPath } from "./ParentPath";
import { bakeAttachFollows } from "./bakeAttachFollows";
import { bakeMountFollow } from "./bakeMountFollow";
import { childrenOf } from "./childrenOf";

export function coupleObjects(
  props: AutoMovieCoreFilmTypes.ICoupleObjectsProps,
): IAutoMovieCoupleObjects.IResult {
  const out: IAutoMovieViolationCollector =
    new AutoMovieCoreViolationCollector();
  const claimed: Set<string> = new Set(
    props.attachments.flatMap((job: IAutoMovieAttachJob): string[] =>
      childrenOf(job.action),
    ),
  );
  const mounts: IAutoMovieStagedSet.IMount[] = props.mounts.filter(
    (mount: IAutoMovieStagedSet.IMount): boolean => !claimed.has(mount.node),
  );

  // The shot's coupling graph: coupled child -> the parents it rides. A
  // claimed child's mount was filtered above, so its edge is absent.
  const entries: Map<string, ICoupling> = new Map();
  function addEdge(child: string, parent: string): void {
    let entry: ICoupling | undefined = entries.get(child);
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
      entries.set(child, entry);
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
      const next: ICoupling | undefined = entries.get(parent);
      if (next !== undefined) visit(next);
    }
    stack.pop();
    entry.active = undefined;
    entry.visited = true;
    order.push(entry);
  }
  for (const entry of entries.values()) visit(entry);

  const clips: IAutoMovieClip[] = [];
  const poses: Map<IAutoMovieMotion, ReturnType<typeof prepareSamplePose>> = new Map();
  const context: ICoupleContext = {
    nodes: props.scene.nodes,
    motions: props.motions,
    preparePose: (
      motion: IAutoMovieMotion,
    ): ReturnType<typeof prepareSamplePose> => {
      let read: ReturnType<typeof prepareSamplePose> | undefined = poses.get(motion);
      if (read === undefined)
        poses.set(motion, (read = prepareSamplePose(motion)));
      return read;
    },
    skeleton: props.skeleton,
    jointAxes: props.jointAxes,
    restFrames: props.restFrames,
    prepareRig: props.prepareRig,
    duration: props.duration,
    // A parent with no baked follow of its own stands on its staged placement
    // all shot, the static path; one with baked follows reads them the way
    // playback does and stands staged wherever none is in effect yet.
    parentPathOf: (parent: string): ParentPath | undefined => {
      const entry: ICoupling | undefined = entries.get(parent);
      if (entry?.baked === undefined) return undefined;
      return (entry.path ??= prepareBakedTransformFromClipsAt(entry.baked, parent));
    },
    keep: (child: string, clip: IAutoMovieClip): void => {
      const entry: ICoupling = entries.get(child)!;
      if (entry.baked === undefined) entry.baked = [];
      entry.baked.push(clip);
      clips.push(clip);
    },
  };
  for (const job of props.attachments)
    for (const child of childrenOf(job.action)) {
      const entry: ICoupling = entries.get(child)!;
      if (entry.jobs === undefined) entry.jobs = [];
      entry.jobs.push(job);
    }
  for (const mount of mounts) entries.get(mount.node)!.mount = mount;

  const events: IAutoMovieInteractionEvent[] = [];
  for (const entry of order) {
    if (cyclic.includes(entry.node)) continue; // unresolvable; the violation stands
    if (entry.jobs !== undefined)
      bakeAttachFollows(entry.node, entry.jobs, context, events);
    else bakeMountFollow(entry.mount!, context, out);
  }
  return { clips, events, violations: out.items };
}
