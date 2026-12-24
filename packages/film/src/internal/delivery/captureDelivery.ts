import type {
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliveryLoss } from "./IDeliveryLoss";
import type { IDeliverySpan } from "./IDeliverySpan";
import type { IDeliveryTarget } from "./IDeliveryTarget";
import { captureDeliveryTracks } from "./captureDeliveryTracks";
import { deliveryFailure } from "./deliveryFailure";
import { deliveryTrackError } from "./deliveryTrackError";
import { prepareDeliveryTrack } from "./prepareDeliveryTrack";

/**
 * Observe one span of the source and pack its channels. A channel that has no
 * destination or no readable value is left out and told in the warnings, and
 * the others are delivered. Fail only where the request ends the capture: its
 * sample limit, a changed revision or a cancellation.
 *
 * @param bindings Destination of each channel of the clip. A channel without one
 *   was left out by the writer, who has told it.
 */
export function captureDelivery(
  span: IDeliverySpan,
  bindings: readonly (IAutoMovieFilmDeliveryPlan.IBinding | undefined)[],
  remaining: number,
  options: Omit<IAutoMovieExportOptions, "revision">,
  spatial: boolean = false,
  priorSamples: number = 0,
): IAutoMovieResult<IDeliveryCapture, IAutoMovieCompilerLocated<IAutoMovieExportError>, null> {
  const { clip, entryId } = span;
  const warnings: IAutoMovieCompilerLocated<IAutoMovieExportError>[] = [];
  const told: Set<string> = new Set();
  const seen: Map<string, readonly (Float64Array | null)[]> = new Map();
  const rates: Map<string, ArrayLike<number>> = new Map();
  let samples: number = 0;
  function tell(...problem: Parameters<typeof deliveryFailure>): void {
    for (const error of deliveryFailure(...problem).errors) {
      // One finding for each fault of a channel. A second instant adds nothing to correct.
      const key: string = JSON.stringify([
        error.segments,
        error.kind,
        error.reason,
      ]);
      if (told.has(key)) continue;
      told.add(key);
      warnings.push(error);
    }
  }
  function capture(
    kept: readonly IDeliveryTarget[],
  ): IDeliveryCapture | IDeliveryLoss {
    return captureDeliveryTracks(span, kept, options, spatial, {
      observe,
      rate,
      tell,
    });
  }
  function result(value: IDeliveryCapture): ReturnType<typeof captureDelivery> {
    return {
      success: true,
      value: { ...value, samples },
      ...(warnings.length ? { warnings } : {}),
    };
  }
  function spend(): IAutoMovieExportError | null {
    return ++samples <= remaining
      ? null
      : deliveryTrackError(
          "capacity",
          "limits.samples",
          priorSamples + samples,
          "The remaining sample reservation",
          "The interval remains unresolved because the capture needs more observations than were reserved.",
          "Increase the sample limit or reduce the interval.",
        );
  }

  const readers: (ReturnType<typeof prepareDeliveryTrack> | undefined)[] = [];
  function observe(
    time: number,
    side: "at" | "before" | "after",
  ): readonly (Float64Array | null)[] | IAutoMovieExportError {
    const key: string = `${time}${side}`;
    const known: readonly (Float64Array | null)[] | undefined = seen.get(key);
    if (known) return known;
    const spent: IAutoMovieExportError | null = spend();
    if (spent) return spent;
    const values: ReturnType<NonNullable<IAutoMovieExportSource.IClip["sample"]>> = clip!.sample!(
      time,
      side,
    );
    if ("domain" in values) return values;
    const row: (Float64Array | null)[] = readers.map(
      (reader, slot): Float64Array | null => {
        const value: ArrayLike<number> | undefined = values[slot];
        return reader && value ? reader.read(value) : null;
      },
    );
    seen.set(key, row);
    return row;
  }
  function rate(
    target: IDeliveryTarget,
    time: number,
    side: "before" | "after",
  ): ArrayLike<number> | IAutoMovieExportError {
    const key: string = `${target.slot}/${time}${side}`;
    const known: ArrayLike<number> | undefined = rates.get(key);
    if (known) return known;
    const spent: IAutoMovieExportError | null = spend();
    if (spent) return spent;
    const value: Float64Array = Float64Array.from(
      target.channel.derivative!(time, side),
    );
    rates.set(key, value);
    return value;
  }

  let kept: IDeliveryTarget[] = [];
  if (clip) {
    const { channels } = clip;
    if (
      !channels?.length ||
      !clip.sample ||
      channels.length !== bindings.length
    )
      tell("A composed evaluation or channel binding is missing. The clip is delivered at rest.", [entryId]);
    else {
      const destinations: Set<string> = new Set();
      for (const [slot, channel] of channels.entries()) {
        const path: string[] = [entryId, ...channel.source, channel.path];
        const binding: IAutoMovieFilmDeliveryPlan.IBinding | undefined = bindings[slot];
        if (!binding) continue;
        const reader: ReturnType<typeof prepareDeliveryTrack> | string = read(
          channel,
          binding,
          path,
          destinations,
        );
        if (typeof reader !== "string" && reader !== null) {
          readers[slot] = reader;
          kept.push({ channel, binding, path, slot, metric: reader.metric });
          continue;
        }
        readers[slot] = undefined;
        tell(
          `${reader ?? "Unsupported property binding or interpolation."} The channel is left out.`,
          path,
        );
      }
    }
  }
  while (kept.length) {
    const taken: IDeliveryCapture | IDeliveryLoss = capture(kept);
    if ("segment" in taken) return result(taken);
    const [problem] = taken.problem;
    if (
      typeof problem !== "string" &&
      (problem.kind === "capacity" ||
      problem.kind === "revision" ||
      problem.kind === "cancelled")
    ) {
      const failure: ReturnType<typeof deliveryFailure> = deliveryFailure(
        ...taken.problem,
      );
      return { ...failure, errors: [...failure.errors, ...warnings] };
    }
    tell(...taken.problem);
    const { target } = taken;
    kept = target ? kept.filter((item): boolean => item !== target) : [];
  }
  return result(capture([]) as IDeliveryCapture);

  function read(
    channel: IAutoMovieExportSource.IChannel, binding: IAutoMovieFilmDeliveryPlan.IBinding,
    path: readonly string[], destinations: Set<string>,
  ): ReturnType<typeof prepareDeliveryTrack> | string {
    if (!Object.hasOwn(DELIVERY_PROPERTIES, channel.path))
      return `The delivery does not know the animated property "${channel.path}".`;
    if (binding.entryId !== entryId || path.length !== binding.path.length ||
      path.some((part: string, j: number): boolean => part !== binding.path[j]) ||
      (binding.type === "node" ? (binding.property !== channel.path || !Number.isSafeInteger(binding.node) || binding.node < 0) :
        !binding.pointer.startsWith("/"))) return "Unmatched channel destination.";
    const address: string = binding.type === "node"
      ? `/nodes/${binding.node}/${binding.property}`
      : binding.pointer;
    if (destinations.has(address))
      return "Multiple channels animate the same property.";
    const reader: ReturnType<typeof prepareDeliveryTrack> = prepareDeliveryTrack(
      span,
      channel,
      binding,
      options.target,
      (reason: string): void => tell(reason, path),
    );
    if (reader) destinations.add(address);
    return reader;
  }
}
