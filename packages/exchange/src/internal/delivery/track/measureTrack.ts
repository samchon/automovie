import { AutoMovieGeometryAnimationChannelsOperations } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IMeasuredTrack } from "./IMeasuredTrack";
import type { ITrackWitness } from "./ITrackWitness";
import { measureRetiming } from "./measureRetiming";
import { replayTrack } from "./replayTrack";

/**
 * Compare one written channel with every observation of its source, on the
 * numbers of 32 bits that a reader of the file decodes. The outcomes are the
 * drift of its keys and the error of its values. The finding tells a source that
 * contradicts itself or a key that cannot be compared.
 */
export function measureTrack(
  take: IAutoMovieFilmDeliveryCapture.ITake,
  slot: number,
): {
  readonly outcomes: readonly IAutoMovieExportOutcome[];
  readonly finding: IAutoMovieExportError | null;
} {
  const { law, metric, measure, channels }: IAutoMovieFilmDeliveryCapture.ITrack =
    take.tracks[slot]!;
  const { start } = take;
  const source: readonly string[] = [...take.prefix, ...law.source, law.path];
  if (take.snapshot)
    return {
      outcomes: [value("baked", 0, 0, ["local-second", String(start)])],
      finding: null,
    };
  const { interpolation, times }: IAutoMovieFilmDeliveryPlan.IChannel = channels[0]!;
  const observed: Map<number, ArrayLike<number>> = new Map();
  for (const [i, time] of take.instants.entries())
    if (take.segment.probes[i]!.side === undefined)
      observed.set(time, take.rows[i]![slot]!);
  const width: number = take.rows[0]![slot]!.length;
  const cubic: boolean = interpolation === "CUBICSPLINE";
  const track: IMeasuredTrack = {
    law: law.interpolation,
    interpolation,
    measure,
    width,
    start,
    seconds: law.times,
    keys: law.times.map((time): ArrayLike<number> => observed.get(time)!),
    observed,
    times: Float32Array.from(times),
    data: Float32Array.from(
      times.flatMap((_, i): number[] => channels.flatMap(({ values }) => values[i]!)),
    ),
    spline: cubic ? channels[0]! : null,
  };
  const sampled: boolean = law.interpolation === "sampled";
  const stride: number = cubic ? 3 * width : width;
  let drift: number = 0;
  let shift: number = start;
  let worst: ITrackWitness = { maximum: 0, second: start };
  for (const [i, time] of law.times.entries()) {
    const change: number = Math.abs(track.times[i]! - (time - start));
    if (change > drift) {
      drift = change;
      shift = time;
    }
    const first: number = i * stride + (cubic ? width : 0);
    const maximum: number =
      AutoMovieGeometryAnimationChannelsOperations.measureChannelDifference(
        measure,
        track.data.subarray(first, first + width),
        track.keys[i]!,
      );
    // Two tuples that have no difference to state.
    if (maximum === Infinity)
      return {
        outcomes: [],
        finding: exportError("binding", JSON.stringify(source), time, "A finite distance",
          "The decoded key cannot be measured.", "Check the source and destination tuples."),
      };
    if (maximum > worst.maximum) worst = { maximum, second: time };
  }
  // The knots of a line can be compared between two clocks. A step or a cubic
  // that moved is compared at the observations below.
  if (drift > 0 && interpolation === "LINEAR") {
    const moved: ITrackWitness = measureRetiming(track);
    if (moved.maximum > worst.maximum) worst = moved;
  }
  const played: ReturnType<typeof replayTrack> = replayTrack(track);
  const between: boolean = played.worst !== null &&
    played.worst.maximum > worst.maximum;
  const { maximum, second }: ITrackWitness = between ? played.worst! : worst;
  return {
    outcomes: [
      {
        source,
        destination: null,
        feature: "timing",
        status: drift > 0 ? "approximated" : "preserved",
        evidence: [
          {
            type: "measured",
            metric: "time-s",
            maximum: drift,
            bound: drift,
            witness: ["second", String(shift)],
          },
        ],
      },
      value(
        sampled
          ? "baked"
          : worst.maximum > 0 || (between && played.changed)
            ? "approximated"
            : "preserved",
        maximum,
        null,
        [
          between
            ? "observed-curve"
            : sampled
              ? "sampled-curve"
              : "declared-curve",
          law.interpolation,
          "local-second",
          String(second),
          "keys",
          String(law.times.length),
        ],
      ),
    ],
    finding: played.contradiction === null
      ? null
      : exportError("binding", JSON.stringify(source), played.contradiction, `A consistent ${law.interpolation} channel`,
          "An observed value contradicts the declared interpolation.",
          "Declare all keys or use an accurate sampled evaluator."),
  };

  function value(
    status: IAutoMovieExportOutcome["status"],
    maximum: number,
    bound: number | null,
    witness: readonly string[],
  ): IAutoMovieExportOutcome {
    return {
      source,
      destination: null,
      feature: "animation",
      status,
      evidence: [{ type: "measured", metric, maximum, bound, witness }],
    };
  }
}
