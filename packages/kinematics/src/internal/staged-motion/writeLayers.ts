import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedLayer,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedLayer,
} from "@automovie/interface";

import { spanOf } from "./spanOf";

/**
 * Write the matter that lies over the links, with the seconds in which more is laid down.
 *
 * What the end of the motion cuts off is not laid down, so the volume is that of the seconds
 * that are left.
 *
 * @param end Second at which the motion ends.
 */
export function writeLayers(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  schedule: IAutoMovieResolvedSchedule,
  end: number,
): readonly IAutoMovieStagedLayer[] {
  /** What is taken from each layer, by its body and its number there. */
  const given: Map<string, IAutoMovieStagedLayer.IAmount[]> = new Map();
  const written = bodies.flatMap(({ layers = [] }, body) =>
    layers.map(({ lays, ...layer }, number) => ({
      key: `${body} ${number}`,
      layer: { ...layer, body, lays: lays.flatMap(writeLay) },
    })),
  );
  return written.map(
    ({ key, layer }): IAutoMovieStagedLayer => ({
      ...layer,
      given: given.get(key) ?? [],
    }),
  );

  function writeLay(
    { begin, end: last, of, volume, ...lay }: IAutoMovieResolvedLayer.ILay,
  ): readonly IAutoMovieStagedLayer.ILay[] {
    const interval: IAutoMovieMotionInterval | null = spanOf(
      schedule,
      begin,
      last,
      [],
      end,
    );
    if (interval === null) return [];
    const whole: number = schedule.seconds[last]! - schedule.seconds[begin]!;
    const laid: number = whole > 0 && whole < Infinity
      ? (volume * (interval.end - interval.start)) / whole
      : volume;
    if (of !== null) {
      const key: string = `${of.body} ${of.layer}`;
      given.set(key, [...(given.get(key) ?? []), { interval, volume: laid }]);
    }
    return [{ ...lay, interval, volume: laid }];
  }
}
