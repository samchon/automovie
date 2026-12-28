import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCellRecord,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type * as Render from "@automovie/render";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import { captureProduction } from "../capture/captureProduction";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";

/**
 * The capture a picked review mark draws its cell with when the caller supplies
 * none: the production's own `automovie capture`, run in `root` with the given
 * tokens through the Chromium capture host, its printed summary kept.
 *
 * It resolves to the record the capture wrote, or to the reason when a cell was
 * not drawn, since a mark must not cite an undrawn cell.
 */
export function captureReviewPick(
  root: string,
  env: Readonly<Record<string, string | undefined>>,
  signal?: AbortSignal,
): AutoMovieHostReview.IPickCapture {
  return async (
    input: AutoMovieHostReview.IPickCaptureInput,
  ): Promise<AutoMovieHostReview.IPickCaptureRecord | AutoMovieHostReview.IPickCaptureMiss> => {
    const render: typeof Render = loadProductionDependency(
      root,
      "@automovie/render",
    );
    const request = render.AutoMovieRenderCapture.parsePlanRequest(
      new Map([
        ["subject", input.subject],
        ["at", String(input.seconds)],
        ["views", input.view],
        ["pick", input.points],
      ]),
    );
    let written: AutoMovieHostReview.IPickCaptureRecord | undefined;
    const result: IAutoMovieResult<
      AutoMovieHostCapture.IOutput,
      | IAutoMovieCaptureAdmissionError
      | IAutoMovieConstraintError
      | IAutoMovieInspectionViewError
      | IAutoMovieVideoEncodingError,
      AutoMovieHostCapture.IOutput | null
    > = await captureProduction({
      root,
      env,
      source: {
        type: "draw",
        module: input.module,
        props: input.props ?? undefined,
      },
      out: input.out,
      request,
      recorded: (file: string, text: string): void => {
        written = { file, text };
      },
      signal,
    });
    if (!result.success)
      return {
        reason: result.errors
          .map((error: (typeof result.errors)[number]): string => JSON.stringify(error))
          .join("\n"),
      };
    const causes: string[] = result.value.record.rows.flatMap(
      (row: IAutoMovieCaptureCellRecord): string[] => (row.success
        ? []
        : [row.cause]),
    );
    if (causes.length !== 0) return { reason: causes.join("\n") };
    return written ?? { reason: "The capture wrote no record." };
  };
}
