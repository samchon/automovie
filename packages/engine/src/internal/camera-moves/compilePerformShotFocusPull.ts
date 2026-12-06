import type { IAutoMovieActionTarget, IAutoMovieCompilePerformShotCameras, IAutoMovieEnginePerformShotGateContext, IAutoMoviePerformShotFrameJob, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineShot } from "../../film/AutoMovieEngineShot";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";
import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";
import type { ICompilePerformShotFocusPullResult } from "./ICompilePerformShotFocusPullResult";
import { prepareSampledPoint } from "./prepareSampledPoint";

/**
 * Admit and resolve one frame action's two focus marks in world metres. The
 * caller consumes located findings before publishing the shot. An automatic
 * frame ends at the next frame's start or the shot end. An explicit frame can
 * end earlier. Both are bounded by the next frame start.
 */
export function compilePerformShotFocusPull(
  context: IAutoMovieEnginePerformShotGateContext,
  props: IAutoMovieCompilePerformShotCameras.IProps,
  job: IAutoMoviePerformShotFrameJob,
  nextStart: number,
): ICompilePerformShotFocusPullResult | null {
  const action: IAutoMoviePerformShotFrameJob["action"] = job.action;
  const pull: NonNullable<
    IAutoMoviePerformShotFrameJob["action"]["focusPull"]
  > = action.focusPull!;
  const path: string = `${context.base}[${job.index}]`;
  const pullPath: string = `${path}.focusPull`;

  if (action.focus === undefined)
    context.out.push(
      "type",
      `${path}.focus`,
      "a focus pull requires an explicit source target",
      action.focus,
    );
  const offset: number = pull.start;
  const duration: number = pull.duration;
  const validOffset: boolean = offset >= 0;
  const validDuration: boolean = duration > 0;
  if (!validOffset)
    context.out.push(
      "range",
      `${pullPath}.start`,
      "a focus pull start must be seconds >= 0 from the frame start",
      pull.start,
    );
  if (!validDuration)
    context.out.push(
      "range",
      `${pullPath}.duration`,
      "a focus pull duration must be seconds > 0",
      pull.duration,
    );
  if (!validOffset || !validDuration) return null;

  const start: number = action.start + offset;
  const requestedEnd: number = action.start + (offset + duration);
  const frameEnd: number =
    action.duration === "auto"
      ? nextStart
      : Math.min(nextStart, action.start + action.duration);

  // Canonicalize decimal sums at a frame boundary using the overlap tolerance.
  const difference: number = requestedEnd - frameEnd;
  const end: number = Math.abs(difference) <= 1e-9 ? frameEnd : requestedEnd;
  if (end <= start || difference > 1e-9) {
    context.out.push(
      "range",
      `${pullPath}.duration`,
      `focus pull marks must be distinct and lie within the frame ending at ${frameEnd}s`,
      pull.duration,
    );
    return null;
  }

  let objects: AutoMovieEngineSequence.ISampleClipSequence | undefined;
  function prepareObjects(): AutoMovieEngineSequence.ISampleClipSequence {
    if (objects !== undefined) return objects;
    const prepared: AutoMovieEngineSequence.ISampleClipSequence =
      prepareSampleClipSequence(props.objectMotions);
    // A caller's live resolver can change borrowed clips between the marks.
    if (context.targetAt === undefined) objects = prepared;
    return prepared;
  }

  const motionContext: IAutoMovieEnginePerformShotGateContext = {
    ...context,
    targetAt: (
      target: IAutoMovieActionTarget,
      t: number,
    ): IAutoMovieVector3 | null =>
      context.targetAt?.(target, t) ??
      prepareSampledPoint(context, props, target, prepareObjects)(t),
  };
  const focus: IAutoMovieVector3 | null =
    action.focus === undefined
      ? null
      : AutoMovieEngineShot.resolvePerformShotTarget(motionContext, {
          target: action.focus,
          path: `${path}.focus`,
          label: "focus pull source",
          subject: "the first focus mark",
          seconds: start,
          formationsFramed: true,
        });
  const from: IAutoMovieVector3 | null = focus === null ? null : { ...focus };
  const to: IAutoMovieVector3 | null =
    AutoMovieEngineShot.resolvePerformShotTarget(motionContext, {
      target: pull.to,
      path: `${pullPath}.to`,
      label: "focus pull destination",
      subject: "the second focus mark",
      seconds: end,
      formationsFramed: true,
    });
  return from === null || to === null
    ? null
    : { focus: from, focusPull: { start, end, to: { ...to } } };
}
