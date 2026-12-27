import type {
  IAutoMovieExportError,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { DELIVERY_STREAMS } from "./DELIVERY_STREAMS";
import type { IDeliveryStreams } from "./IDeliveryStreams";
import { deliveryProblem } from "./deliveryProblem";
import { trackResidual } from "./trackResidual";
import { turnKeepsDirection } from "./turnKeepsDirection";

/**
 * Lay out the keys of one channel as the file holds them, with the source
 * seconds of the keys that were written. What the file can hold only roughly
 * is written and told. A loss is a rate that the file cannot hold.
 *
 * Endpoint derivatives outside the selected interval are unused. Preserve
 * encodeGltfTrack's convex-control scale test and its signed source and
 * encoded arc test.
 *
 * @reference [glTF](https://github.com/KhronosGroup/glTF): cubic spline and linear animation tracks
 */
export function packDeliveryTrack(
  { channel, binding, keys: source, read, rate: rateAt, tell: report, editorial }: IAutoMovieFilmDeliveryCapture.IPackProps,
): IAutoMovieFilmDeliveryCapture.Packing {
  const { path } = binding;
  const { positive, streams }: IDeliveryStreams = DELIVERY_STREAMS[channel.path];
  // A quaternion and its negative are one orientation, and its curve runs on the sphere.
  const turns: boolean = channel.path === "rotation";
  function tell(
    reason: string,
    kind: IAutoMovieExportError["kind"],
    time: number,
  ): void {
    report(deliveryProblem(reason, path, kind, time));
  }
  const law: IAutoMovieFilmDeliveryPlan.IStream["interpolation"] =
    channel.interpolation === "sampled" ? "LINEAR" : channel.interpolation;
  const start: number = source[0]!;
  const keys: number[] = [];
  for (const [i, time] of source.entries()) {
    const relative: number = time - start;
    const encoded: number = Math.fround(relative);
    if (encoded !== relative && law === "STEP" && editorial && i === source.length - 1 &&
      trackResidual(turns ? "turn" : "component", read(time), read(keys.at(-1)!)) === 0) continue;
    // Binary32 overflow or two source keys on one encoded instant.
    if (
      encoded === Infinity ||
      (keys.length > 0 &&
      encoded <= Math.fround(keys.at(-1)! - start))
    ) {
      tell(
        "Two keys fall on one instant of the file. The later one is left out.",
        "interval",
        time,
      );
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
      const data: number[] = new Array<number>(tuple.length * 3).fill(0);
      let rounded: boolean = tuple.some(
        (value): boolean => value !== Math.fround(value),
      );
      for (let k: number = 0; k < tuple.length; ++k)
        data[tuple.length +
        k] = tuple[k]!;
      for (let sign: number = -1; sign <= 1; sign += 2) {
        const neighbor: number | undefined = keys[i + sign];
        if (neighbor === undefined) continue;
        const rate: ReturnType<typeof rateAt> = rateAt(
          t,
          sign < 0 ? "before" : "after",
        );
        if ("domain" in rate) return { type: "unread", finding: rate };
        const base: number = (sign + 1) * tuple.length;
        for (let j: number = 0; j < tuple.length; ++j) {
          const value: number | undefined = rate[j];
          // A steep rate can overflow the 32-bit number of the file.
          if (
            rate.length !== tuple.length ||
            value === undefined ||
            Math.abs(Math.fround(value)) === Infinity
          )
            return { type: "loss", finding:
              deliveryProblem("A cubic key has no rate that can be written. The channel is left out.", path, "binding", t) };
          rounded ||= value !== Math.fround(value);
          // A knot of zero may rest there.
          if (
            positive &&
            tuple[j]! + (neighbor - t) * value / 3 <= 0 &&
            (tuple[j] !== 0 || value !== 0)
          )
            tell("The cubic curve can fall to zero or below between its keys.", "interval", t);
          data[base + j] = value;
        }
      }
      if (rounded)
        tell("A cubic key or rate is rounded to the precision of the file.", "loss", t);
      if (turns && previous) {
        const third: number = (t - keys[i - 1]!) / 3;
        const first: number[] = previous.slice(4, 8);
        const last: number[] = data.slice(4, 8);
        if (!turnKeepsDirection([first, first.map((x, k): number => x + third * previous[8 + k]!),
          last.map((x, k): number => x - third * data[k]!), last]))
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
      for (let j: number = 0; j < 4; ++j) {
        declared += previous[j]! * row[j]!;
        encoded += Math.fround(previous[j]!) * Math.fround(row[j]!);
      }
      if (
        interpolation !== "STEP" &&
        (!declared ||
        !encoded ||
        (declared <
        0) !== (encoded <
        0))
      )
        tell("The rotation has an ambiguous or changed shortest path. Insert an intermediate orientation.", "interval", t);
      if (encoded < 0) for (let j: number = 0; j < 4; ++j) row[j] = -row[j]!;
    }
    values.push(row);
  }
  const times: number[] = keys.map((time: number): number => time - start);
  if (streams.length === 1 || binding.type !== "pointer")
    return { type: "packed", keys, channels: [{ ...binding, path, interpolation, times, values }] };
  const parent: string = binding.pointer.slice(1, -streams[0].length);
  return { type: "packed", keys, channels: streams.map((
    name,
    i,
  ): IAutoMovieFilmDeliveryPlan.IChannel =>
    ({ ...binding, path, interpolation, times, pointer: `/${parent}${name}`, values: values.map((
      row,
    ): number[] => [row[i]!]) })) };
}
