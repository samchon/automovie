import type {
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliveryMatch } from "./IDeliveryMatch";
import { captureDeliverySpan } from "./captureDeliverySpan";
import { deliveryFailure } from "./deliveryFailure";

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
  const unread = new Set<NonNullable<IDeliveryMatch["span"]["clip"]>>();
  try {
    for (const match of matches) {
      // Clips that no edit joins share the document of the first.
      const document: string = (match.span.source ? match : matches[0]!).span.entryId;
      const captured: ReturnType<typeof captureDeliverySpan> = captureDeliverySpan({
        ...match,
        unread,
        warnings,
        options: request,
        writer,
        remaining: readable - samples,
        prior: samples,
        spatial: spatialDocuments.has(document),
      });
      if (!captured.success) return captured;
      samples += captured.value.samples;
      takes.push(captured.value.take);
    }
  } catch (error) {
    const failure = deliveryFailure(
      error instanceof Error ? error.message : "The generation could not be captured.",
    );
    return warnings.length ? { ...failure, warnings } : failure;
  }
  return {
    success: true,
    value: { takes },
    ...(warnings.length ? { warnings } : {}),
  };
}
