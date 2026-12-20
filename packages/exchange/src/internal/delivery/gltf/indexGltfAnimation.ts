import type {
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

/** Preserve destination order and every measurement for a qualified source. */
export function indexGltfAnimation(
  channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[],
  outcomes: readonly IAutoMovieExportOutcome[],
): {
  channels: ReadonlyMap<string, readonly IAutoMovieFilmDeliveryPlan.IChannel[]>;
  outcomes: ReadonlyMap<string, readonly IAutoMovieExportOutcome[]>;
} {
  const entries = new Map<string, IAutoMovieFilmDeliveryPlan.IChannel[]>();
  for (const channel of channels) {
    const id = channel.entryId;
    const rows = entries.get(id);
    if (rows) rows.push(channel);
    else entries.set(id, [channel]);
  }
  const paths = new Map<string, IAutoMovieExportOutcome[]>();
  for (const item of outcomes) {
    const source = item.source;
    if (source[0] !== "shot" && source[0] !== "clip") continue;
    const key = JSON.stringify(source);
    const matches = paths.get(key);
    if (matches) matches.push(item);
    else paths.set(key, [item]);
  }
  return { channels: entries, outcomes: paths };
}
