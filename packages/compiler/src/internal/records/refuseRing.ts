import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import { finding } from "../diagnostics/finding";
import type { IRequest } from "./IRequest";

/**
 * End the request, because a computation needs its own answer. `names` are the
 * computations of the ring in the order in which they called each other. The
 * finding begins with the least name, so it is the same wherever the ring was
 * entered.
 */
export function refuseRing(request: IRequest, names: readonly string[]): never {
  const turns: readonly (readonly string[])[] = names
    .map((_, i): readonly string[] => [...names.slice(i), ...names.slice(0, i)])
    .sort(Plain.comparePlainKeys);
  const ring: readonly string[] = turns[0]!;
  request.refusal = finding("cycle", [], [], [...ring, ring[0]!].join(" -> "),
    "Computations that do not wait for each other",
    "Each of these computations needs the answer of the next one, and the last one that of the first.",
    "Report it. The fault lies in the program and in no declaration.");
  throw request.refusal;
}
