import type {
  IAutoMovieStagingIntervalTracks,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

import type { ICoordinateKey } from "./ICoordinateKey";
import type { ICoordinateTrack } from "./ICoordinateTrack";
import type { ITrackMark } from "./ITrackMark";
import { intervalCoordinates } from "./intervalCoordinates";

/** Center transitions on interval boundaries and share their knots across coordinates. */
export function intervalTracks(
  source: IAutoMovieStagingIntervalTracks,
  lasts: number,
): readonly ICoordinateTrack[] {
  const { cues, change }: IAutoMovieStagingIntervalTracks = source;
  const offsets: Map<string | undefined, ReadonlyMap<string, number>> = new Map();
  const coordinates: ReadonlyMap<string, IAutoMovieStagingTracks.IChange> = intervalCoordinates(
    source,
    (
      shape: string | undefined,
      values: ReadonlyMap<string, number>,
    ): typeof offsets =>
      offsets.set(shape, values),
  );
  const rest: ReadonlyMap<string, number> = offsets.get(undefined)!;
  const marks: ITrackMark[] = [];
  const half: number = change / 2;
  marks.push({ second: 0 });
  if (cues[0].begin > half) marks.push({ second: cues[0].begin - half });
  for (let i: number = 0; i < cues.length; ++i) {
    const { shape, begin, end, share = 1 }: IAutoMovieStagingTracks.ICue = cues[i]!;
    const vector: Omit<ITrackMark, "second"> = {
      offsets: offsets.get(shape)!,
      share,
    };
    if (end - begin > change)
      marks.push({ second: begin + half, ...vector }, { second: end - half, ...vector });
    else marks.push({ second: (begin + end) / 2, ...vector });
    const next: IAutoMovieStagingTracks.ICue | undefined = cues[i + 1];
    if (next !== undefined && next.begin - end > change) {
      marks.push({ second: end + half });
      if (next.begin - half > end + half)
        marks.push({ second: next.begin - half });
    }
  }
  marks.push({ second: lasts });
  return [...coordinates].map(
    (
      [name, { of, axis }]: [string, IAutoMovieStagingTracks.IChange],
    ): ICoordinateTrack => {
      const base: number | undefined = rest.get(name);
      return {
        of,
        ...(axis === undefined ? {} : { axis }),
        owned: base !== undefined,
        keys: marks.map(
          ({ second, offsets: changes, share }: ITrackMark): ICoordinateKey => ({
            second,
            value: (base ?? 0) + (changes === undefined ? 0 : share! * (changes.get(name) ?? 0)),
          }),
        ),
      };
    },
  );
}
