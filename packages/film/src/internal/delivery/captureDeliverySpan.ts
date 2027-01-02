import type {
  AutoMovieExportMetric,
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryLoss } from "./IDeliveryLoss";
import type { IDeliveryMatch } from "./IDeliveryMatch";
import type { IDeliveryProperty } from "./IDeliveryProperty";
import type { IDeliveryTarget } from "./IDeliveryTarget";
import { captureDeliveryTracks } from "./captureDeliveryTracks";
import { deliveryFailure } from "./deliveryFailure";
import { deliveryTrackError } from "./deliveryTrackError";

/**
 * Observe one span of the source and let the writer pack its channels. A
 * channel that has no destination or no readable value is left out and told in
 * the warnings, and the others are delivered. Fail only where the request ends
 * the capture: its sample limit, a changed revision or a cancellation.
 */
export function captureDeliverySpan(
  { span, bindings, options, writer, remaining, unread, warnings = [], prior = 0, spatial = false }: IDeliveryMatch & {
    /** Shared in capture order so a throwing reader cannot erase preceding findings. */
    readonly warnings?: IAutoMovieCompilerLocated<IAutoMovieExportError>[];
    /** A failed clip stays at rest in later spans of the same capture. */
    readonly unread?: Set<IAutoMovieExportSource.IClip>;
    readonly options: Omit<IAutoMovieExportOptions, "revision">;
    readonly writer: IAutoMovieFilmDeliveryCapture.IWriter;
    /** Samples that this span may still read. */
    readonly remaining: number;
    /** Samples that the spans before it have read. */
    readonly prior?: number;
    /** Whether the middle of each interval is observed too, for a study of the skin. */
    readonly spatial?: boolean;
  },
): IAutoMovieResult<
  { readonly take: IAutoMovieFilmDeliveryCapture.ITake; readonly samples: number },
  IAutoMovieCompilerLocated<IAutoMovieExportError>,
  null
> {
  const { clip, entryId, scene = null } = span;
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
  ): IAutoMovieFilmDeliveryCapture.ITake | IDeliveryLoss {
    return captureDeliveryTracks(span, kept, options, spatial, writer, {
      observe,
      rate,
      tell,
    });
  }
  function result(take: IAutoMovieFilmDeliveryCapture.ITake): ReturnType<typeof captureDeliverySpan> {
    return {
      success: true,
      value: { take, samples },
      ...(warnings.length ? { warnings } : {}),
    };
  }
  function spend(): IAutoMovieExportError | null {
    return ++samples <= remaining
      ? null
      : deliveryTrackError(
          "capacity",
          "limits.samples",
          prior + samples,
          "The remaining sample reservation",
          "The interval remains unresolved because the capture needs more observations than were reserved.",
          "Increase the sample limit or reduce the interval.",
        );
  }

  type Reader = ReturnType<IAutoMovieFilmDeliveryCapture.IWriter["prepareTrack"]>;
  const readers: (Reader | undefined)[] = [];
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
    if ("domain" in values) {
      unread?.add(clip!);
      return values;
    }
    const row: (Float64Array | null)[] = readers.map(
      (reader, slot): Float64Array | null => {
        const value: ArrayLike<number> | undefined = values[slot];
        if (!reader || !value) return null;
        const tuple = reader(value);
        // A pass-through writer can return a view of the borrowed sample.
        return tuple && ArrayBuffer.isView(value) && tuple.buffer === value.buffer
          ? tuple.slice()
          : tuple;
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
  if (clip && !unread?.has(clip)) {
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
        const reader: Reader | string = read(
          channel,
          binding,
          path,
          destinations,
        );
        if (typeof reader === "function") {
          readers[slot] = reader;
          const property: IDeliveryProperty = DELIVERY_PROPERTIES[channel.path];
          kept.push({ channel, binding, path, slot, metric: metricOf(channel, property), measure: property.measure });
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
    const taken: IAutoMovieFilmDeliveryCapture.ITake | IDeliveryLoss = capture(kept);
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
      return warnings.length ? { ...failure, warnings } : failure;
    }
    tell(...taken.problem);
    const { target } = taken;
    if (!target && clip) unread?.add(clip);
    kept = target ? kept.filter((item): boolean => item !== target) : [];
  }
  return result(capture([]) as IAutoMovieFilmDeliveryCapture.ITake);

  function read(
    channel: IAutoMovieExportSource.IChannel, binding: IAutoMovieFilmDeliveryPlan.IBinding,
    path: readonly string[], destinations: Set<string>,
  ): Reader | string {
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
    const reader: Reader = writer.prepareTrack({
      channel,
      binding,
      target: options.target,
      snapshot: span.localStart === span.localEnd,
      scene,
      aspect: span.aspect ?? null,
      tell: (finding: IAutoMovieExportError): void => tell(finding, path),
    });
    if (reader) destinations.add(address);
    return reader;
  }

  /** A directional light is measured by what it gives, any other by what it sends. */
  function metricOf(
    { source }: IAutoMovieExportSource.IChannel,
    { metrics: [metric, directional] }: IDeliveryProperty,
  ): AutoMovieExportMetric {
    return directional && scene?.lights.some(({ id, type }): boolean => id === source[3] && type === "directional")
      ? directional
      : metric;
  }
}
