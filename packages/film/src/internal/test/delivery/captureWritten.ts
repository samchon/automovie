import type {
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliverySpan } from "../../delivery/IDeliverySpan";
import { captureDeliverySpan } from "../../delivery/captureDeliverySpan";
import { PLAIN_WRITER } from "./PLAIN_WRITER";

/** Capture one span with a writer that changes no value, with all its written channels in one list. */
export function captureWritten(
  span: IDeliverySpan,
  bindings: readonly (IAutoMovieFilmDeliveryPlan.IBinding | undefined)[],
  remaining: number,
  options: Omit<IAutoMovieExportOptions, "revision">,
): IAutoMovieResult<
  IAutoMovieFilmDeliveryCapture.ITake & {
    readonly samples: number;
    readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
  },
  IAutoMovieCompilerLocated<IAutoMovieExportError>,
  null
> {
  const captured: ReturnType<typeof captureDeliverySpan> = captureDeliverySpan({
    span, bindings, remaining, options, writer: PLAIN_WRITER,
  });
  if (!captured.success) return captured;
  const { take, samples } = captured.value;
  return { ...captured, value: { ...take, samples, channels: take.tracks.flatMap(({ channels }) => channels) } };
}
