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
import { packDeliveryTrack } from "../../delivery/packDeliveryTrack";
import { prepareDeliveryTrack } from "../../delivery/prepareDeliveryTrack";

/** Capture one span for a glTF file, with all its written channels in one list. */
export function captureWritten(
  span: IDeliverySpan,
  bindings: readonly (IAutoMovieFilmDeliveryPlan.IBinding | undefined)[],
  remaining: number,
  options: Omit<IAutoMovieExportOptions, "revision">,
  spatial: boolean = false,
): IAutoMovieResult<
  IAutoMovieFilmDeliveryCapture.ITake & {
    readonly samples: number;
    readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
  },
  IAutoMovieCompilerLocated<IAutoMovieExportError>,
  null
> {
  const captured: ReturnType<typeof captureDeliverySpan> = captureDeliverySpan({
    span, bindings, remaining, options, spatial,
    writer: { prepareTrack: prepareDeliveryTrack, packTrack: packDeliveryTrack },
  });
  if (!captured.success) return captured;
  const { take, samples } = captured.value;
  return { ...captured, value: { ...take, samples, channels: take.tracks.flatMap(({ channels }) => channels) } };
}
