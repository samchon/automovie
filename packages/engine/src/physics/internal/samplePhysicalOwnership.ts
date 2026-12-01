import type { IAutoMoviePhysicalOwnershipEvent } from "@automovie/interface";

/*
 * Resolve the last causal native authority change for one segment. Live caches
 * and solver-free archives share this exact arbitrary-time selection; no
 * authored clock reconstructs contact activation or return completion.
 */
export function prepareSamplePhysicalOwnership(
  events: readonly IAutoMoviePhysicalOwnershipEvent[],
  duration: number,
): (
  body: string,
  bone: string,
) => (t: number) => IAutoMoviePhysicalOwnershipEvent["kind"] {
  return (body, bone) => {
  const own: readonly IAutoMoviePhysicalOwnershipEvent[] = events.filter(
    (entry): boolean => entry.body === body && entry.bone === bone,
  );
  return (t): IAutoMoviePhysicalOwnershipEvent["kind"] => {
    if (t < 0 || t > duration)
      throw new Error("Physics ownership read outside completed film");
    for (let index: number = own.length - 1; index >= 0; index--) {
      const entry: IAutoMoviePhysicalOwnershipEvent = own[index]!;
      if (entry.seconds <= t) return entry.kind;
    }
    throw new Error(`Physics ownership segment missing: ${body}/${bone}`);
  };
  };
}
