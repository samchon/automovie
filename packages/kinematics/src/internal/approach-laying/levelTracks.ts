import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveTerm } from "./ICurveTerm";
import type { ITrack } from "./ITrack";
import type { ITrackLimits } from "./ITrackLimits";
import { placeReturn } from "./placeReturn";
import { prepareLevelStep } from "./prepareLevelStep";
import { sumTerms } from "./sumTerms";

/**
 * Let a coordinate go to each target by the step that needs the least acceleration at its greatest speed, or
 * nothing where a way is longer than that speed can go in its time.
 *
 * The rate at the begin runs out and comes back in the time to the first target. Two more ways let the rate at each
 * target come up and run out beside its step too, so no way has to be long enough to gain it: one within the room that
 * the range leaves on both sides, and one as soon as the acceleration allows, which goes back the least. The last one
 * goes through all values and speeds by one cubic each.
 */
export function levelTracks(
  track: ITrack,
  { speed, acceleration, least, most }: ITrackLimits,
): readonly ITrack[] {
  const targets: ITrack.ITarget[] = [];
  /** The acceleration that is left beside each step. */
  const spare: number[] = [];
  for (const [k, target] of track.targets.entries()) {
    const way: number = Math.abs(
      target.value[0]! - (track.targets[k - 1] ?? track).value[0]!,
    );
    const seconds: number = target.second - target.time.begin;
    // Without a cruise the greatest speed is twice the mean one.
    const greatest: number = Math.min(2, (speed * seconds) / way);
    if (greatest <= 1) return [];
    const step: ITrack.ITarget["step"] = way === 0
      ? target.step
      : prepareLevelStep(target.step.peak, greatest);
    targets.push({ ...target, step });
    // Its pieces are parabolas, and one without a way takes nothing.
    spare.push(
      acceleration - (way === 0 ? 0 : (way * 2 * Math.max(...[2, 6, 10].map((
        at,
      ) => Math.abs(step.coefficients[at]!)))) / (seconds * seconds)),
    );
  }

  const ends = [{ ...track, second: track.start }, ...targets];
  const rates: readonly number[] = ends.map(({ second, rate }, k) =>
    (k === 0 ? rate![0]! : rate === null ? 0 : rate[0]! - sumTerms(track.over, 1, second, "left").rates[0]!));
  /** Seconds that a rate at one end takes over the gap before it or behind it. */
  const secondsOf = (
    rate: number,
    gap: number,
    sign: 1 | -1,
    isSoon: boolean,
  ): number => {
    const [from, to] = [ends[gap]!, ends[gap + 1]!];
    const isUp: boolean = sign * rate > 0;
    const room: number = Math.min(
      ...[from, to].map(({ value }) => (isUp ? most - value[0]! : value[0]! - least)),
    );
    return Math.min(
      to.second - from.second,
      room > track.tolerance ? room / (placeReturn.FARTHEST * Math.abs(rate)) : Infinity,
      // Without a stated acceleration nothing says how soon it is.
      isSoon && spare[gap]! > 0 && spare[gap]! < Infinity ? (placeReturn.HARDEST * Math.abs(rate)) / spare[gap]! : Infinity,
    );
  };
  const placeRates = (isSoon: boolean): readonly (readonly ICurveTerm[])[] => rates.map((
    rate,
    k,
  ) => {
    if (rate === 0) return [];
    const before: number = k === 0 ? 0 : secondsOf(rate, k - 1, -1, isSoon);
    // Behind the last target it runs out as it came.
    const after: number = k + 1 < ends.length ? secondsOf(rate, k, 1, isSoon) : before;
    return [placeReturn(ends[k]!.second, before, after, Float64Array.of(rate))];
  });

  const still: ITrack = { ...track, targets, rate: new Float64Array(1) };
  const withTerms = (terms: readonly (readonly ICurveTerm[])[]): ITrack => ({
    ...still,
    targets: targets.map((target, k) => ({
      ...target,
      beside: [
        ...target.beside,
        ...(k === 0 ? terms[0]! : []),
        ...terms[k + 1]!,
      ],
    })),
  });
  const first: number = rates[0]!;
  const plain: ITrack = first === 0
    ? still
    : withTerms(
        rates.map((_, k) => (k === 0
          ? [
              placeReturn(
                track.start,
                0,
                ends[1]!.second - track.start,
                Float64Array.of(first),
              ),
            ]
          : [])),
      );
  return rates.every((rate) => rate === 0)
    ? [plain]
    : [
        plain,
        withTerms(placeRates(false)),
        withTerms(placeRates(true)),
        ...joinEnds(),
      ];

  /**
   * One cubic from each target to the next, through both values and speeds. It wastes nothing where a way goes on as it
   * comes, because the step does not have to gain a speed there against the one that runs out.
   */
  function joinEnds(): readonly ITrack[] {
    const isPlain: boolean = track.targets.every((
      { rate, time, through, beside },
      k,
    ) =>
      rate !== null && time.begin <= ends[k]!.second && through.length === 0 && beside.length === 0);
    if (!isPlain) return [];
    const values: readonly number[] = ends.map(({ second, value }, k) =>
      value[0]! - sumTerms(track.over, 1, second, k === 0 ? "right" : "left").values[0]!);
    const coefficients: Float64Array = new Float64Array(4 * targets.length);
    targets.forEach(({ second }, k) =>
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        4 * k,
        second - ends[k]!.second,
        values[k]!,
        rates[k]!,
        values[k + 1]!,
        rates[k + 1]!,
      ),
    );
    const last: number = targets.length;
    const way: ICurveTerm = {
      times: Float64Array.from(ends, ({ second }) => second),
      coefficients,
      sizes: Float64Array.of(1),
    };
    const after: readonly ICurveTerm[] = rates[last] === 0
      ? []
      : [
          placeReturn(
            ends[last]!.second,
            0,
            secondsOf(rates[last]!, last - 1, -1, true),
            Float64Array.of(rates[last]!),
          ),
        ];
    return [
      withTerms([
        [way],
        ...targets.map((_, k) => (k === last - 1 ? after : [])),
      ]),
    ];
  }
}
