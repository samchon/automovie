import type {
  IAutoMovieMotionCapture,
  IAutoMovieMotionComposeFrame,
  IAutoMovieMotionCurve,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionHold,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionTransformTrack,
} from "@automovie/interface";

import type { IMotionFrameProjection } from "./IMotionFrameProjection";
import type { IMotionPoseProjection } from "./IMotionPoseProjection";
import type { IMotionRun } from "./IMotionRun";
import type { IMotionScope } from "./IMotionScope";
import { bindMotionEntity } from "./bindMotionEntity";
import { captureMotionRoot } from "./captureMotionRoot";
import { composeMotionFrame } from "./composeMotionFrame";
import { motionOccurrence } from "./motionOccurrence";
import { prepareMotionTrack } from "./prepareMotionTrack";
import { countMotionWork } from "./trace/countMotionWork";
import { traceMotionFrame } from "./trace/traceMotionFrame";

/**
 * Remember up to two reached projections per declaration. The input plans come only from
 * movement adapters that rebind live terrain and own immutable readers.
 * Read all time inputs before reuse, including the sign of a zero instant.
 */
export function bindMotionFrame(
  run: IMotionRun,
  scope: IMotionScope,
  slot: number,
  request:
    | { type: "capture"; command: IAutoMovieMotionCapture; plan: IAutoMovieMotionEntityPlan; projection?: IMotionPoseProjection; instant: number; start: number; end: number }
    | { type: "track"; command: IAutoMovieMotionCurve | IAutoMovieMotionHold; start: number; end: number }
    | { type: "composeFrame"; command: IAutoMovieMotionComposeFrame; parent: IAutoMovieMotionTransformTrack; local: IAutoMovieMotionTransformTrack },
): IAutoMovieMotionTransformTrack | undefined {
  const { command }: typeof request = request;
  const head: IMotionFrameProjection | undefined = run.next.frames?.get(
    command,
  );
  function matches(
    candidate: IMotionFrameProjection | undefined,
  ): IMotionFrameProjection | undefined {
    if (candidate === undefined) return undefined;
    switch (request.type) {
      case "capture":
        if (candidate.type !== "capture" || candidate.plan !== request.plan ||
            !Object.is(candidate.instant, request.instant)) return undefined;
        break;
      case "track":
        if (candidate.type !== "track") return undefined;
        break;
      case "composeFrame":
        return candidate.type === "composeFrame" && candidate.parent === request.parent &&
          candidate.local === request.local ? candidate : undefined;
    }
    return Object.is(candidate.frame.start, request.start) && Object.is(candidate.frame.end, request.end)
      ? candidate
      : undefined;
  }
  const known: IMotionFrameProjection | undefined = matches(head)
    ?? matches(run.next.alternateFrames?.get(command))
    ?? matches(run.previous.frames?.get(command))
    ?? matches(run.previous.alternateFrames?.get(command));
  const origin: IAutoMovieMotionOccurrence | undefined = run.trace &&
    motionOccurrence(scope, slot);
  const generation: number = run.generation;
  let entry: IMotionFrameProjection;
  if (known === undefined && run.trace !== undefined)
    countMotionWork(run.trace, generation, origin!, "prepare");
  if (known !== undefined) entry = known;
  else switch (request.type) {
    case "capture": {
      const { plan, instant, start, end }: typeof request = request;
      const frame: IAutoMovieMotionTransformTrack | undefined =
        captureMotionRoot(
          request.command,
          plan,
          instant,
          start,
          end,
          bindMotionEntity(run, plan, request.projection)?.root,
        );
      if (frame === undefined) return undefined;
      entry =
        { type: "capture", generation, producer: origin, plan, instant, frame };
      break;
    }
    case "track": {
      const frame: ReturnType<typeof prepareMotionTrack> = prepareMotionTrack(
        request.command,
        request.start,
        request.end,
      );
      if (frame.type !== "transform")
        throw new Error("Expected a declared transform channel.");
      entry = { type: "track", generation, producer: origin, frame };
      break;
    }
    case "composeFrame": {
      const { parent, local }: typeof request = request;
      const frame: IAutoMovieMotionTransformTrack | undefined = composeMotionFrame(
        parent,
        local,
      );
      if (frame === undefined) return undefined;
      entry =
        { type: "composeFrame", generation, producer: origin, parent, local, frame };
      break;
    }
  }
  if (known === undefined && run.trace !== undefined)
    entry =
      { ...entry, frame: traceMotionFrame(run.trace, generation, origin!, entry.frame) };
  if (head !== entry) {
    if (head !== undefined)
      (run.next.alternateFrames ??= new Map()).set(command, head);
    (run.next.frames ??= new Map()).set(command, entry);
  }
  if (
    run.trace !== undefined &&
    entry === known &&
    entry.producer !== undefined
  ) {
    const { root, path, iterations }: IAutoMovieMotionOccurrence = entry.producer;
    run.trace({
      type: "shared",
      canonical: path.at(-1)!,
      generation,
      slot,
      execution: { ...origin!, stage: "binding", attempt: 0, consumer: slot },
      producer: { root, path: [...path], iterations: [...iterations] },
      producerGeneration: entry.generation,
      versions: [],
    });
  }
  return entry.frame;
}
