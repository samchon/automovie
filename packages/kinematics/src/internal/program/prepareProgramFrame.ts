import { AutoMovieGeometryRigidTransform as Transform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCommand,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionOutput,
  IAutoMovieMotionTransformTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export function prepareProgramFrame(
  command: Extract<Context.IData<IAutoMovieMotionCommand>, { type: "capture" | "composeFrame" }>,
  occurrence: IAutoMovieMotionOccurrence,
  seconds: (name: string) => number,
  slot: (name: string) => IAutoMovieMotionOutput | undefined,
): IAutoMovieMotionFrameOutput | null {
  if (command.type === "capture") {
    const source: IAutoMovieMotionOutput | undefined = slot(command.movement);
    if (
      !source ||
      (source.type !== "leggedMove" &&
      source.type !== "ackermannDrive")
    )
      return null;
    if (!source.value.success)
      return { type: "frame", occurrence, value: source.value };
    const plan: IAutoMovieMotionEntityPlan = "plan" in source.value.value
      ? source.value.value.plan
      : source.value.value;
    const instant: number = seconds(command.instant);
    const start: number = seconds(command.start);
    const end: number = seconds(command.end);
    if (!(end >= start && Number.isFinite(instant))) return null;
    const root: IAutoMovieRigidTransform = plan.root?.(instant) ??
      plan.pose(instant).root;
    return {
      type: "frame",
      occurrence,
      value: {
        success: true,
        value: {
          type: "transform",
          start,
          end,
          channel: command.channel,
          at: () => structuredClone(root),
        },
      },
    };
  }
  const parent: IAutoMovieMotionOutput | undefined = slot(command.parent);
  if (parent?.type !== "frame") return null;
  if (!parent.value.success) return { ...parent, occurrence };
  const local: IAutoMovieMotionOutput | undefined = slot(command.local);
  if (local?.type !== "track" || local.value.type !== "transform") return null;
  const p: IAutoMovieMotionTransformTrack = parent.value.value;
  const l: IAutoMovieMotionTransformTrack = local.value;
  const start: number = Math.max(p.start, l.start);
  const end: number = Math.min(p.end, l.end);
  if (end < start || l.channel.toFrame !== p.channel.fromFrame) return null;
  const place: ReturnType<typeof Transform.prepareCompose> = Transform.prepareCompose(
    p.at(start),
  );
  return {
    type: "frame",
    occurrence,
    value: {
      success: true,
      value: {
        type: "transform",
        start,
        end,
        channel: { ...l.channel, toFrame: p.channel.toFrame },
        at: (t) => place(l.at(Math.max(start, Math.min(end, t)))),
      },
    },
  };
}
