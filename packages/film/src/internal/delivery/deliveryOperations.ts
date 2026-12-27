import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliverySpan } from "./IDeliverySpan";
import { admitDelivery } from "./admitDelivery";
import { captureDelivery } from "./captureDelivery";
import { deliveryFailure } from "./deliveryFailure";
import { deliverySpans } from "./deliverySpans";
import { holdDeliveryClip } from "./holdDeliveryClip";
import { measureDelivery } from "./measureDelivery";
import { measureDeliveryInfluences } from "./measureDeliveryInfluences";
import { placeSurfaceSwitch } from "./placeSurfaceSwitch";
import { shareSurfaceTolerance } from "./shareSurfaceTolerance";
import { simplifySurfaceMotion } from "./simplifySurfaceMotion";

export function deliveryOperations(
  clock: IAutoMovieFilmFrameClock,
): Pick<
  IAutoMovieCompilerFilm,
  | "planDelivery"
  | "admitDelivery"
  | "simplifySurfaceMotion"
  | "placeSurfaceSwitch"
  | "holdDeliveryClip"
  | "shareSurfaceTolerance"
> {
  function planDelivery(
    input: IAutoMovieFilmDeliveryPlan.IRequest,
  ): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
    if (input.type !== "generation")
      return deliveryFailure("This subject requires a pinned generation with resolved destination bindings.");
    const { generation, request: options, bindings, resources, influences: studies = [] } = input;
    const { limits } = options;
    const readable: number = limits.samples ?? Number.MAX_SAFE_INTEGER;
    if (
      ![readable, limits.captureBytes, limits.outputBytes].every((
      n: number,
    ): boolean => Number.isSafeInteger(n) && n > 0)
    )
      return deliveryFailure("Invalid output, sample or capture limits.", ["limits"], "capacity");
    if (generation.revision !== options.revision)
      return deliveryFailure("The generation revision changed.", ["revision"], "revision", generation.revision);
    const bytes: number = generation.captureBytes;
    if (
      !Number.isSafeInteger(bytes) ||
      bytes < 0 ||
      bytes > limits.captureBytes
    )
      return deliveryFailure("The acquired generation exceeds its capture reservation.", ["limits.captureBytes"], "capacity", bytes);
    const spans: IDeliverySpan[] | null = deliverySpans(
      options,
      generation,
      clock,
    );
    if (!spans)
      return deliveryFailure("Missing or ambiguous source occurrence, interval or clip.", ["evaluation"], "interval");
    const { outcomes } = generation;
    /** What is wrong in a subject that is delivered as far as it goes. */
    const lacks: IAutoMovieCompilerLocated<IAutoMovieExportError>[] = [];
    const ids: Set<string> = new Set(
      spans.map((item: IDeliverySpan): string => item.entryId),
    );
    for (const [i, resource] of resources.entries()) {
      if (!ids.has(resource.path[0]!) || !resource.property)
        return deliveryFailure("An unqualified resource is outside the selected occurrence.", ["resources", i]);
      // Destination records and streams belong to the writer's output budget.
      // The generation has already charged the detached source at acquisition.
    }
    const captures: IDeliveryCapture[] = [];
    let used: number = 0;
    let samples: number = 0;
    for (const span of spans) {
      // The bindings keep the order of the channels. One that is absent belongs to a channel the writer left out.
      const bound: (IAutoMovieFilmDeliveryPlan.IBinding | undefined)[] = [];
      for (const channel of span.clip?.channels ?? []) {
        const next: IAutoMovieFilmDeliveryPlan.IBinding | undefined = bindings[used];
        const path: string[] = [span.entryId, ...channel.source, channel.path];
        const own: boolean = next?.path.length === path.length &&
          path.every((part: string, i: number): boolean => part === next.path[i]);
        bound.push(own ? next : undefined);
        if (own) ++used;
      }
      const captured: ReturnType<typeof captureDelivery> = captureDelivery(span, bound,
        readable - samples, options, studies.some((study): boolean =>
          study.document === (span.source ? span.entryId : spans[0]!.entryId)), samples);
      if (!captured.success)
        return { ...captured, value: structuredClone(outcomes) };
      if (captured.warnings) lacks.push(...captured.warnings);
      samples += captured.value.samples;
      captures.push(captured.value);
    }
    if (used !== bindings.length || (!used &&
      !resources.length))
      return deliveryFailure("Unmatched or empty delivery bindings.");
    const measured: ReturnType<typeof measureDelivery> = measureDelivery(
      resources,
      captures,
      options,
      outcomes,
    );
    if (!measured.success) return measured;
    if (measured.warnings) lacks.push(...measured.warnings);
    const influences: ReturnType<typeof measureDeliveryInfluences> = studies.length
      ? measureDeliveryInfluences(studies, resources, captures)
      : [];
    if (!influences)
      lacks.push(...deliveryFailure(
        "Invalid palette, node hierarchy or packed influence. The skin is written and its reduction is not measured.",
        ["influences"],
      ).errors);
    return {
      success: true,
      value: {
        type: "plan",
        outcomes: measured.value,
        influences: influences ?? [],
        expected: {
          resources,
          channels: captures.flatMap(
            ({ channels }): readonly IAutoMovieFilmDeliveryPlan.IChannel[] => channels,
          ),
        },
        segments: captures.map(({ segment }) => segment),
      },
      ...(lacks.length ? { warnings: lacks } : {}),
    };
  }
  return {
    planDelivery(input): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
      try {
        return planDelivery(input);
      } catch (error) {
        return deliveryFailure(
          error instanceof Error
            ? error.message
            : "The generation could not be captured.",
        );
      }
    },
    admitDelivery,
    simplifySurfaceMotion,
    placeSurfaceSwitch,
    holdDeliveryClip,
    shareSurfaceTolerance,
  };
}
