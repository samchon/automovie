import { AutoMovieGeometryAnimationChannelsOperations } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { TRACK_VALUES } from "./TRACK_VALUES";
import { trackProblem } from "./trackProblem";
import { turnKeepsDirection } from "./turnKeepsDirection";

/**
 * Lay out the keys of one channel as a glTF file holds them, with the source
 * seconds of the keys that were written. What the file can hold only roughly
 * is written and told. A loss is a rate that the file cannot hold.
 *
 * Endpoint derivatives outside the selected interval are unused.
 *
 * @param joined Keep mandatory keys until the shot lead is applied on the file clock.
 *
 * @reference [glTF](https://github.com/KhronosGroup/glTF): cubic spline and linear animation tracks
 */
export function packTrack(
  { channel, binding, keys: source, read, rate: rateAt, tell: report, editorial }: IAutoMovieFilmDeliveryCapture.IPackProps,
  joined: boolean = false,
): IAutoMovieFilmDeliveryCapture.Packing {
  const { path } = binding;
  const { positive } = TRACK_VALUES[channel.path];
  // A quaternion and its negative are one orientation, and its curve runs on the sphere.
  const turns: boolean = channel.path === "rotation";
  const law: IAutoMovieFilmDeliveryPlan.IStream["interpolation"] =
    channel.interpolation === "sampled" ? "LINEAR" : channel.interpolation;
  const start: number = source[0]!;
  const keys: number[] = [];
  for (const [i, time] of source.entries()) {
    const relative: number = time - start;
    const encoded: number = Math.fround(relative);
    if (
      encoded !== relative && law === "STEP" && editorial && i === source.length - 1 &&
      AutoMovieGeometryAnimationChannelsOperations.measureChannelDifference(
        turns ? "turn" : "component",
        read(time),
        read(keys.at(-1)!),
      ) === 0
    )
      continue;
    // Binary32 overflow or two source keys on one encoded instant.
    if (
      encoded === Infinity ||
      (!joined && keys.length > 0 && encoded <= Math.fround(keys.at(-1)! - start))
    ) {
      tell("Two keys fall on one instant of the file. The later one is left out.", "interval", time);
      continue;
    }
    if (encoded !== relative && law !== "LINEAR")
      tell("A key is written at the nearest instant the file can hold.", "interval", time);
    keys.push(time);
  }
  const interpolation: typeof law = keys.length === 1 ? "STEP" : law;
  const values: number[][] = [];
  for (const [i, t] of keys.entries()) {
    const tuple: Float64Array = read(t);
    const previous: number[] | undefined = values[i - 1];
    if (interpolation === "CUBICSPLINE") {
      const width: number = tuple.length;
      const data: number[] = new Array<number>(width * 3).fill(0);
      let rounded: boolean = false;
      for (const [k, value] of tuple.entries()) {
        data[width + k] = value;
        rounded ||= value !== Math.fround(value);
      }
      for (const [side, neighbor, base] of [
        ["before", keys[i - 1], 0],
        ["after", keys[i + 1], 2 * width],
      ] as const) {
        if (neighbor === undefined) continue;
        const rate: ReturnType<typeof rateAt> = rateAt(t, side);
        if ("domain" in rate) return { type: "unread", finding: rate };
        for (let k: number = 0; k < width; ++k) {
          const value: number | undefined = rate[k];
          // A steep rate can overflow the 32-bit number of the file.
          if (
            rate.length !== width ||
            value === undefined ||
            Math.abs(Math.fround(value)) === Infinity
          )
            return {
              type: "loss",
              finding: trackProblem("A cubic key has no rate that can be written. The channel is left out.", path, "binding", t),
            };
          rounded ||= value !== Math.fround(value);
          // A knot of zero may rest there.
          if (
            positive &&
            tuple[k]! + (neighbor - t) * value / 3 <= 0 &&
            (tuple[k] !== 0 || value !== 0)
          )
            tell("The cubic curve can fall to zero or below between its keys.", "interval", t);
          data[base + k] = value;
        }
      }
      if (rounded)
        tell("A cubic key or rate is rounded to the precision of the file.", "loss", t);
      if (turns && previous) {
        const third: number = (t - keys[i - 1]!) / 3;
        const first: number[] = previous.slice(4, 8);
        const last: number[] = data.slice(4, 8);
        if (!turnKeepsDirection([
          first,
          first.map((x, k): number => x + third * previous[8 + k]!),
          last.map((x, k): number => x - third * data[k]!),
          last,
        ]))
          tell("The rotation curve passes zero, where it has no direction. Insert an intermediate orientation or change the rates.",
            "interval", t);
      }
      values.push(data);
      continue;
    }
    const row: number[] = Array.from(tuple);
    if (turns && previous) {
      let declared: number = 0;
      let encoded: number = 0;
      for (let k: number = 0; k < 4; ++k) {
        declared += previous[k]! * row[k]!;
        encoded += Math.fround(previous[k]!) * Math.fround(row[k]!);
      }
      if (
        interpolation !== "STEP" &&
        (declared === 0 || encoded === 0 || declared < 0 !== encoded < 0)
      )
        tell("The rotation has an ambiguous or changed shortest path. Insert an intermediate orientation.", "interval", t);
      if (encoded < 0) for (let k: number = 0; k < 4; ++k) row[k] = -row[k]!;
    }
    values.push(row);
  }
  const written: IAutoMovieFilmDeliveryPlan.IChannel = {
    ...binding,
    interpolation,
    times: keys.map((time): number => time - start),
    values,
  };
  if (written.type === "node" || channel.path !== "coneAngle")
    return { type: "packed", keys, channels: [written] };
  // KHR_lights_punctual keeps both edges of a spot in one object, and each has its own sampler.
  const spot: `/${string}` = `/${written.pointer.slice(1, written.pointer.lastIndexOf("/"))}`;
  return {
    type: "packed",
    keys,
    channels: ["outerConeAngle", "innerConeAngle"].map(
      (name, i): IAutoMovieFilmDeliveryPlan.IChannel => ({
        ...written,
        pointer: `${spot}/${name}`,
        values: values.map((row): number[] => [row[i]!]),
      }),
    ),
  };

  function tell(
    reason: string,
    kind: IAutoMovieExportError["kind"],
    time: number,
  ): void {
    report(trackProblem(reason, path, kind, time));
  }
}
