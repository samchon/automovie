import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type {
  AutoMovieRenderCaptureFolder,
  AutoMovieRenderDrawSession,
} from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { IAutoMovieHostCaptureInput } from "../../capture/IAutoMovieHostCaptureInput";
import { readProductionRevision } from "../production/readProductionRevision";
import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import { beginCaptureStage } from "./beginCaptureStage";
import { resolveCaptureFolder } from "./resolveCaptureFolder";

/** Capture and publish one prepared subject, closing its session on completion or failure. */
export async function capturePreparedSession(
  host: Pick<IOpenedCaptureHost, "render" | "root" | "observe">,
  session: Pick<
    AutoMovieRenderDrawSession,
    "subject" | "speak" | "drawing" | "close"
  >,
  props: IAutoMovieHostCaptureInput,
): Promise<
  IAutoMovieResult<
    IAutoMovieCaptureCompleteRecord,
    | IAutoMovieVideoEncodingError
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError,
    IAutoMovieCaptureCompleteRecord | null
  >
> {
  const { render }: Pick<IOpenedCaptureHost, "render"> = host;
  const warnings: (
    | IAutoMovieVideoEncodingError
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError
  )[] = [];
  try {
    const root: string = resolveCaptureFolder(
      host.root,
      props.out ?? null,
      session.subject.name,
    );
    props.admitFolder?.(root);

    // A film with a sound list speaks in its stills as in its delivered
    // frames: the same lines on the same clock give the same mouths.
    const {
      sound,
      fps,
      durationSeconds,
    }: AutoMovieRenderDrawSession["subject"] = session.subject;
    if (sound !== undefined) {
      const rate: IAutoMovieResult<
        IAutoMovieProductionFrameRate,
        IAutoMovieVideoEncodingError,
        null
      > = render.AutoMovieRenderVideo.frameRate(fps);
      if (!rate.success) return rate;
      warnings.push(...(rate.warnings ?? []));
      const frameRate: IAutoMovieProductionFrameRate = session.subject.schedule?.rate ?? rate.value;
      let totalFrames: number;
      if (session.subject.schedule) totalFrames = session.subject.schedule.frames.length;
      else {
        const compiler: AutoMovieCompiler = new AutoMovieCompiler();
        try {
          const count = compiler.film.clock.frameCount(durationSeconds, frameRate);
          if (!count.success)
            return {
              success: false, value: null, warnings,
              errors: count.errors.map((issue): IAutoMovieVideoEncodingError => ({
                domain: "video-encoding", kind: "clock", severity: "error",
                path: issue.path, value: durationSeconds, expected: issue.expected,
                reason: issue.reason, fix: issue.fix,
              })),
            };
          totalFrames = count.value;
        } finally {
          compiler.close();
        }
      }
      const dialogue: IAutoMovieResult<
        IAutoMovieMixFilmSound.ILine[],
        IAutoMovieVideoEncodingError,
        IAutoMovieMixFilmSound.ILine[] | null
      > = await render.AutoMovieRenderAudio.admitDialogue({
        sound,
        frameRate,
        totalFrames,
        read: (file: string): Promise<Uint8Array> =>
          fs.readFile(path.resolve(host.root, file)),
      });
      warnings.push(...(dialogue.warnings ?? []));
      if (!dialogue.success)
        return {
          ...dialogue,
          value: null,
          ...(warnings.length === 0 ? {} : { warnings }),
        };
      await session.speak(
        render.AutoMovieRenderAudio.planDialogueMouths({
          lines: dialogue.value,
          speakers: sound.speakers,
          frameRate,
        }),
      );
    }
    const planned: IAutoMovieResult<
      IAutoMovieCapturePlan,
      | IAutoMovieCaptureAdmissionError
      | IAutoMovieConstraintError
      | IAutoMovieInspectionViewError,
      null
    > = render.AutoMovieRenderCapture.plan({
      request: props.request,
      subject: session.subject,
      cuts: [],
    });
    warnings.push(...(planned.warnings ?? []));
    if (!planned.success)
      return { ...planned, ...(warnings.length === 0 ? {} : { warnings }) };
    const plan: IAutoMovieCapturePlan = planned.value;
    const folder: AutoMovieRenderCaptureFolder =
      await render.AutoMovieRenderCaptureFolder.open({
        storage: props.storage ?? fs,
        root,
        round: props.request.round,
        compare: props.request.compare,
        ...(props.resume?.reuse === true ? { resume: true } : {}),
      });
    const completed: (() => void) | undefined = beginCaptureStage(
      host.observe,
      "capture-run",
    );
    const captured: IAutoMovieResult<
      IAutoMovieCaptureCompleteRecord,
      IAutoMovieCaptureAdmissionError
    > = await render.AutoMovieRenderCapture.run({
      plan,
      draw: (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> =>
        session.drawing(cell, plan),
      folder,
      revision: readProductionRevision(host.root),
      match: "cell",
      ...(props.section === undefined ? {} : { section: props.section }),
      ...(props.resume === undefined ? {} : { resume: props.resume }),
    });
    completed?.();
    warnings.push(...(captured.warnings ?? []));
    return { ...captured, ...(warnings.length === 0 ? {} : { warnings }) };
  } finally {
    await session.close();
  }
}
