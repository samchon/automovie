import type { IAutoMovieAttachJob } from "@automovie/interface";
import {
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
  IAutoMovieSceneNode,
} from "@automovie/interface";
import { AutoMovieEngineHumanoidJointAxes } from "../../kinematics/AutoMovieEngineHumanoidJointAxes";
import { compilePreparedAttach } from "./compilePreparedAttach";
import { handoffEvents } from "./handoffEvents";
import { handoffVelocities } from "./handoffVelocities";
import type { ICoupleContext } from "./ICoupleContext";

/*
 * Bake one child's per-beat `attachTo` follows and their handoff events. A
 * handoff, the same child attached to two parents over disjoint spans, would
 * otherwise bake two clips with one `attach:<child>` id, an uncommittable
 * duplicate (#989). The child's attachments are processed in start order and
 * repeats suffixed (`attach:<child>:2`, ...), so the first keeps the stable id;
 * runtime authority follows track start and producer order, not the suffix.
 */
export function bakeAttachFollows(
  child: string,
  jobs: readonly IAutoMovieAttachJob[],
  context: ICoupleContext,
  events: IAutoMovieInteractionEvent[],
): void {
  const ordered: IAutoMovieAttachJob[] = [...jobs].sort(
    (a: IAutoMovieAttachJob, b: IAutoMovieAttachJob): number =>
      a.action.start - b.action.start,
  );
  ordered.forEach((job: IAutoMovieAttachJob, occurrence: number): void => {
    const parent: string = job.action.parent;
    const end: number =
      job.action.duration === "auto"
        ? context.duration
        : Math.min(job.action.start + job.action.duration, context.duration);
    // The action scan admitted only a staged, rigged parent.
    const baked: IAutoMovieClip = compilePreparedAttach(context, {
      child,
      bone: job.action.bone,
      offset: job.action.offset,
      parentTransform: context.nodes.find(
        (node: IAutoMovieSceneNode): boolean => node.id === parent,
      )!.transform,
      parentTransformAt: context.parentPathOf(parent),
      parentSkeleton: context.skeleton(parent)!,
      parentMotion: context.motions[parent],
      start: job.action.start,
      duration: end - job.action.start,
      shotDuration: context.duration,
      jointAxes:
        context.jointAxes?.(parent) ?? AutoMovieEngineHumanoidJointAxes,
      restFrames: context.restFrames?.(parent),
    });
    events.push(
      ...handoffEvents(
        child,
        parent,
        job.action.start,
        end,
        job.index,
        handoffVelocities(baked),
      ),
    );
    context.keep(
      child,
      occurrence === 0
        ? baked
        : { ...baked, id: `${baked.id}:${occurrence + 1}` },
    );
  });
}
