import type { IPhaseInputs } from "./IPhaseInputs";

/** Multiple phase ends can name the same performance beats with different counts. */
export function prepareBeatSource(
  inputs: IPhaseInputs,
  short?: (entity: string, event: string, available: number) => void,
): ((
  entity: string, event: string, count: number,
) => readonly number[] | null) | undefined {
  if (!inputs.beats) return undefined;
  const tracks = new Map<string, Map<string, { raw: readonly number[]; prefix: number[] }>>();
  return (entity, event, count) => {
    let events = tracks.get(entity);
    if (!events) tracks.set(entity, events = new Map());
    let series = events.get(event);
    if (!series) {
      const raw = inputs.beats!(entity, event);
      if (!raw) return null;
      events.set(event, series = { raw, prefix: [] });
    }
    const { raw, prefix } = series;
    if (raw.length < count) {
      short?.(entity, event, raw.length);
      return null;
    }
    while (prefix.length < count) {
      const time = raw[prefix.length]!;
      if (
        !Number.isFinite(time) ||
        !(prefix.length ? time > prefix[prefix.length - 1]! : time >= inputs.start)
      )
        return null;
      prefix.push(time);
    }
    return prefix;
  };
}
