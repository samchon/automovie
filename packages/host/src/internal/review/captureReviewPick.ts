import type { AutoMovieRenderCapture } from "@automovie/render";
import type {
  IAutoMovieVideoEncodingError,
  IAutoMovieInspectionViewError,
  IAutoMovieConstraintError,
  IAutoMovieCaptureAdmissionError,
  IAutoMovieResult,
} from "@automovie/interface";
import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type * as Render from "@automovie/render";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import { captureProduction } from "../capture/captureProduction";

/**
 * The capture a picked review mark draws its cell with when the caller supplies
 * none: the production's own `automovie capture`, run in `root` with the given
 * tokens through the Chromium capture host, its printed summary kept.
 *
 * It resolves to the record the capture wrote, and rejects with that summary
 * when a cell was not drawn, since a mark must not cite an undrawn cell.
 */
export function captureReviewPick(
  root: string,
  env: Readonly<Record<string, string | undefined>>,
): AutoMovieHostReview.IPickCapture {
  return async (
    input: AutoMovieHostReview.IPickCaptureInput,
  ): Promise<AutoMovieHostReview.IPickCaptureRecord> => {
    const render: typeof Render = loadProductionDependency(
      root,
      "@automovie/render",
    );
    const request = render.AutoMovieRenderCapture.parsePlanRequest(
      new Map([
        ["subject", input.subject],
        ["at", String(input.seconds)],
        ["views", "film"],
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
    });
    if (
      !result.success ||
      !result.value.record.rows.every((row) => row.success) ||
      written === undefined
    )
      throw new Error(`The picked cell was not drawn.`);
    return written;
  };
}
