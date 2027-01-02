import type { IAutoMovieTransform } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { aggregatePartMass } from "../part-model/aggregatePartMass";
import { deferredPartIds } from "../part-model/deferredPartIds";
import { placePartMass } from "../part-model/placePartMass";

/** Delay tensors only when the contribution bounds admit every later product; skip completely on `"rig"`. */
export function assembleMass(
  items: readonly IAutoMovieGeometryPartCompiled.IMassItem[],
  frames: ReadonlyMap<string, IAutoMovieTransform>,
  demand: "omit" | "rig" | undefined,
  issues: ModelIssues,
): ReturnType<typeof aggregatePartMass> & { readonly deferred: ReadonlySet<string> | undefined } {
  if (demand === "rig")
    return { deferred: undefined, masses: {}, moments: {}, properties: null, linkProperties: {} };
  const deferred = demand === "omit" && items.length ? deferredPartIds(items, frames) : undefined;
  if (deferred || !items.length)
    return { deferred, masses: {}, moments: {}, properties: null, linkProperties: {} };
  const local = new Map(items.map((item) => [item.partId, item]));
  return { deferred, ...aggregatePartMass(placePartMass(items, frames), frames, issues, { local }) };
}
