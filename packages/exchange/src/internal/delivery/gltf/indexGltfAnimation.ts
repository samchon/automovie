import type {
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IGltfPathIndex } from "./IGltfPathIndex";
import { getGltfPath } from "./getGltfPath";
import { setGltfPath } from "./setGltfPath";

/** Preserve destination order and every measurement for a qualified source. */
export function indexGltfAnimation(
  channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[],
  outcomes: readonly IAutoMovieExportOutcome[],
): {
  channels: ReadonlyMap<string, readonly IAutoMovieFilmDeliveryPlan.IChannel[]>;
  outcomes: IGltfPathIndex<IAutoMovieExportOutcome[]>;
} {
  const entries = new Map<string, IAutoMovieFilmDeliveryPlan.IChannel[]>();
  for (const channel of channels) {
    const id = channel.entryId;
    const rows = entries.get(id);
    if (rows) rows.push(channel);
    else entries.set(id, [channel]);
  }
  const paths: IGltfPathIndex<IAutoMovieExportOutcome[]> = {
    children: new Map(),
  };
  for (const item of outcomes) {
    const source = item.source;
    if (source[0] !== "shot" && source[0] !== "clip") continue;
    const matches: IAutoMovieExportOutcome[] | undefined = getGltfPath(
      paths,
      source,
    );
    if (matches) matches.push(item);
    else setGltfPath(paths, source, [item]);
  }
  return { channels: entries, outcomes: paths };
}
