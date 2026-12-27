import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureSampling,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRenderCaptureFolder,
  AutoMovieRenderDrawSession,
} from "@automovie/render";
import * as fs from "node:fs/promises";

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
    "subject" | "drawing" | "movement" | "close"
  >,
  props: IAutoMovieHostCaptureInput,
): Promise<
  IAutoMovieResult<
    IAutoMovieCaptureCompleteRecord,
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError,
    IAutoMovieCaptureCompleteRecord | null
  >
> {
  const { render }: Pick<IOpenedCaptureHost, "render"> = host;
  const warnings: (
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError
  )[] = [];
  let outcome:
    | IAutoMovieResult<
        IAutoMovieCaptureCompleteRecord,
        | IAutoMovieCaptureAdmissionError
        | IAutoMovieConstraintError
        | IAutoMovieInspectionViewError,
        IAutoMovieCaptureCompleteRecord | null
      >
    | undefined;
  let primary: unknown;
  let hasPrimary: boolean = false;
  let closeError: unknown;
  let hasCloseError: boolean = false;
  try {
    const root: string = resolveCaptureFolder(
      host.root,
      props.out ?? null,
      session.subject.name,
    );
    props.admitFolder?.(root);
    // Only the placed subject knows which frames show its movement.
    const { sampling }: Pick<typeof props.request, "sampling"> = props.request;
    const sampled: IAutoMovieCaptureSampling =
      sampling.kind === "movement" && props.request.cue === undefined
        ? await session.movement(
            sampling,
            `Choosing the frames of ${session.subject.name} by movement`,
          )
        : sampling;
    const planned: IAutoMovieResult<
      IAutoMovieCapturePlan,
      | IAutoMovieCaptureAdmissionError
      | IAutoMovieConstraintError
      | IAutoMovieInspectionViewError,
      null
    > = render.AutoMovieRenderCapture.plan({
      request: { ...props.request, sampling: sampled },
      subject: session.subject,
      cuts: [],
    });
    warnings.push(...(planned.warnings ?? []));
    if (!planned.success) {
      outcome = { ...planned, ...(warnings.length === 0 ? {} : { warnings }) };
    } else {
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
        draw: (
          cell: IAutoMovieCaptureCell,
        ): Promise<IAutoMovieCaptureDrawing> =>
          session.drawing(cell, plan),
        folder,
        revision: readProductionRevision(host.root),
        match: "cell",
        ...(props.section === undefined ? {} : { section: props.section }),
        ...(props.resume === undefined ? {} : { resume: props.resume }),
      });
      completed?.();
      warnings.push(...(captured.warnings ?? []));
      outcome = { ...captured, ...(warnings.length === 0 ? {} : { warnings }) };
    }
  } catch (error) {
    primary = error;
    hasPrimary = true;
  } finally {
    try {
      await session.close();
    } catch (error) {
      closeError = error;
      hasCloseError = true;
    }
  }
  if (hasPrimary) {
    if (hasCloseError)
      throw new AggregateError(
        [primary, closeError],
        "Capture session and cleanup failed.",
        { cause: primary },
      );
    throw primary;
  }
  if (hasCloseError) throw closeError;
  return outcome!;
}
