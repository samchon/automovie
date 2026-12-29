import type {
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliveryMatch } from "./IDeliveryMatch";
import { captureDeliverySpan } from "./captureDeliverySpan";

/** Observe every matched span within the sample limit of the request, and let the writer pack its channels. */
export function captureDelivery(
  matches: readonly IDeliveryMatch[],
  { request, influences = [] }: Pick<IAutoMovieFilmDeliveryGeneration, "request" | "influences">,
  writer: IAutoMovieFilmDeliveryCapture.IWriter,
): IAutoMovieResult<
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieCompilerLocated<IAutoMovieExportError>,
  null
> {
  const readable: number = request.limits.samples ?? Number.MAX_SAFE_INTEGER;
  const spatialDocuments: ReadonlySet<string> = new Set(
    influences.map((study): string => study.document),
  );
  const takes: IAutoMovieFilmDeliveryCapture.ITake[] = [];
  const warnings: IAutoMovieCompilerLocated<IAutoMovieExportError>[] = [];
  let samples: number = 0;
  for (const match of matches) {
    // Clips that no edit joins share the document of the first.
    const document: string = (match.span.source ? match : matches[0]!).span.entryId;
    const captured: ReturnType<typeof captureDeliverySpan> = captureDeliverySpan({
      ...match,
      options: request,
      writer,
      remaining: readable - samples,
      prior: samples,
      spatial: spatialDocuments.has(document),
    });
    if (!captured.success) return captured;
    if (captured.warnings) warnings.push(...captured.warnings);
    samples += captured.value.samples;
    takes.push(captured.value.take);
  }
  return {
    success: true,
    value: { takes },
    ...(warnings.length ? { warnings } : {}),
  };
}
