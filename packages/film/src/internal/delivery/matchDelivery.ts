import type {
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieFilmFrameClock,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliveryMatch } from "./IDeliveryMatch";
import type { IDeliverySpan } from "./IDeliverySpan";
import { deliveryFailure } from "./deliveryFailure";
import { deliverySpans } from "./deliverySpans";

/**
 * Find the spans that a request plays, with the destination of each of their
 * channels. Fail where the request does not fit its generation, before any
 * value of the source is read.
 */
export function matchDelivery(
  { generation, request, bindings, resources }: IAutoMovieFilmDeliveryGeneration,
  clock: IAutoMovieFilmFrameClock,
): IAutoMovieResult<IDeliveryMatch[], IAutoMovieCompilerLocated<IAutoMovieExportError>, null> {
  const { limits } = request;
  if (
    ![limits.samples ?? 1, limits.captureBytes, limits.outputBytes].every((
    n: number,
  ): boolean => Number.isSafeInteger(n) && n > 0)
  )
    return deliveryFailure("Invalid output, sample or capture limits.", ["limits"], "capacity");
  if (generation.revision !== request.revision)
    return deliveryFailure("The generation revision changed.", ["revision"], "revision", generation.revision);
  const bytes: number = generation.captureBytes;
  if (
    !Number.isSafeInteger(bytes) ||
    bytes < 0 ||
    bytes > limits.captureBytes
  )
    return deliveryFailure("The acquired generation exceeds its capture reservation.", ["limits.captureBytes"], "capacity", bytes);
  const spans: IDeliverySpan[] | null = deliverySpans(
    request,
    generation,
    clock,
  );
  if (!spans)
    return deliveryFailure("Missing or ambiguous source occurrence, interval or clip.", ["evaluation"], "interval");
  const ids: Set<string> = new Set(
    spans.map((item: IDeliverySpan): string => item.entryId),
  );
  for (const [i, resource] of resources.entries())
    // Destination records and streams belong to the writer's output budget.
    // The generation has already charged the detached source at acquisition.
    if (!ids.has(resource.path[0]!) || !resource.property)
      return deliveryFailure("An unqualified resource is outside the selected occurrence.", ["resources", i]);
  let used: number = 0;
  const matches: IDeliveryMatch[] = spans.map((span): IDeliveryMatch => ({
    span,
    // The bindings keep the order of the channels. One that is absent belongs to a channel the writer left out.
    bindings: (span.clip?.channels ?? []).map((channel): IAutoMovieFilmDeliveryPlan.IBinding | undefined => {
      const next: IAutoMovieFilmDeliveryPlan.IBinding | undefined = bindings[used];
      const path: string[] = [span.entryId, ...channel.source, channel.path];
      if (
        next?.path.length !== path.length ||
        path.some((part: string, i: number): boolean => part !== next.path[i])
      )
        return undefined;
      ++used;
      return next;
    }),
  }));
  return used !== bindings.length || (!used && !resources.length)
    ? deliveryFailure("Unmatched or empty delivery bindings.")
    : { success: true, value: matches };
}
