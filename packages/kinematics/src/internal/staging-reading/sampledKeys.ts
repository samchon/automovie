import type {
  IAutoMovieStagingSampledTracks,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

import type { ICoordinateKey } from "./ICoordinateKey";

/** Piecewise linear composition. A change of slope can occur at a sample or a crossed row. */
export function sampledKeys(
  samples: IAutoMovieStagingSampledTracks["samples"],
  rows: IAutoMovieStagingTracks.IRead["rows"],
): readonly ICoordinateKey[] {
  const keys: ICoordinateKey[] = [];
  function add(second: number, value: number): void {
    if (keys.at(-1)?.second !== second) keys.push({ second, value });
  }
  // The cursor follows the input even when it reverses. Each segment visits only its crossed rows.
  let next: number = 0;
  for (let i: number = 0; i < samples.length; ++i) {
    const { second, number }: IAutoMovieStagingTracks.ISample = samples[i]!;
    while (next < rows.length && rows[next]!.number < number) ++next;
    while (next > 0 && rows[next - 1]!.number >= number) --next;
    const below: IAutoMovieStagingTracks.IRow | undefined = rows[next - 1];
    const above: IAutoMovieStagingTracks.IRow | undefined = rows[next];
    if (below === undefined) add(second, rows[0].value);
    else if (above === undefined) add(second, below.value);
    else {
      const share: number = (number -
        below.number) /
        (above.number -
        below.number);
      add(second, below.value + share * (above.value - below.value));
    }
    const following: IAutoMovieStagingTracks.ISample | undefined = samples[i +
      1];
    if (
      following === undefined ||
      following.second <= second ||
      following.number === number
    )
      continue;
    const direction: number = following.number > number ? 1 : -1;
    for (
      let r: number = direction > 0 ? next : next - 1;
      r >= 0 && r < rows.length;
      r += direction
    ) {
      const row: IAutoMovieStagingTracks.IRow = rows[r]!;
      if (
        direction > 0 ? row.number >= following.number : row.number <= following.number
      )
        break;
      if (row.number === number) continue;
      const share: number = (row.number - number) / (following.number - number);
      add(second + share * (following.second - second), row.value);
    }
  }
  return keys;
}
