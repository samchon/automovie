import type {
  AutoMovieFilmFindingKind, IAutoMovieCompilerFilm, IAutoMovieCompilerQueryContext, IAutoMovieCompilerRequest,
  IAutoMovieExportOptions, IAutoMovieExportOutcome, IAutoMovieFilmDeliveryPlan, IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { DeliveryPlan } from "./DeliveryPlan";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliverySpan } from "./IDeliverySpan";
import { captureDelivery } from "./captureDelivery";
import { deliveryFailure } from "./deliveryFailure";
import { deliverySpans } from "./deliverySpans";
import { measureDelivery } from "./measureDelivery";
import { staticDelivery } from "./staticDelivery";

export function deliveryOperations(request: IAutoMovieCompilerRequest, clock: IAutoMovieFilmFrameClock, owner: object):
  Pick<IAutoMovieCompilerFilm, "planDelivery" | "assessDelivery"> {
  function digest(data: IAutoMovieFilmDeliveryPlan.IContent): string {
    const result: IFilmResult<string> = request.run<string, AutoMovieFilmFindingKind>({},
      (context: IAutoMovieCompilerQueryContext) => ({ success: true, value: context.digest(data) }));
    if (!result.success) throw new Error(result.errors[0]!.reason);
    return result.value;
  }
  function planDelivery(input: IAutoMovieFilmDeliveryPlan.IRequest): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
    const options: Omit<IAutoMovieExportOptions, "revision"> = input.type === "generation" ? input.request : input;
    const { limits } = options;
    if (![limits.samples, limits.captureBytes, limits.outputBytes].every((n: number): boolean => Number.isSafeInteger(n) && n > 0))
      return deliveryFailure("Invalid output, sample or capture limits.");
    let resources: readonly IAutoMovieFilmDeliveryPlan.IResource[];
    let bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[] = [];
    let spans: readonly IDeliverySpan[];
    let outcomes: readonly IAutoMovieExportOutcome[] = [];
    let bytes: number = 0;
    if (input.type === "generation") {
      const { generation } = input;
      if (generation.revision !== input.request.revision || generation.metersPerUnit !== 1 ||
        generation.basis !== "right-handed-y-up") return deliveryFailure("The generation revision, units or basis changed.");
      bytes = generation.captureBytes;
      if (!(Number.isSafeInteger(bytes) && bytes >= 0 && bytes <= limits.captureBytes))
        return deliveryFailure("The acquired generation exceeds its capture reservation.");
      const resolved: IDeliverySpan[] | null = deliverySpans(input.request, generation, clock);
      if (!resolved) return deliveryFailure("Missing or ambiguous source occurrence, interval or clip.");
      spans = resolved;
      bindings = input.bindings;
      outcomes = generation.outcomes;
      resources = input.resources;
      for (const outcome of outcomes)
        if (outcome.status !== "preserved" && !options.allow.some((grant): boolean =>
          grant.feature === outcome.feature && grant.loss === outcome.status && (grant.source === null ||
            (grant.source.length === outcome.source.length && grant.source.every((part, i): boolean => part === outcome.source[i])))))
          return deliveryFailure("An upstream loss has no matching authorization.", outcome.source);
    } else if (input.type === "model" && input.evaluation.type === "rest") {
      const entryId: string = input.model.model.id;
      const staticResources: ReturnType<typeof staticDelivery> = staticDelivery(entryId, input.model.model.parts);
      if (!staticResources) return deliveryFailure("This model requires resolved destination bindings.");
      resources = staticResources;
      spans = [{ entryId, clip: null, localStart: 0, localEnd: 0, origin: 0, output: [0, 0], source: null }];
    } else return deliveryFailure("This subject requires a pinned generation with resolved destination bindings.");
    const ids: Set<string> = new Set(spans.map((item: IDeliverySpan): string => item.entryId));
    for (const [i, resource] of resources.entries()) {
      if (!ids.has(resource.path[0]!) || !resource.property || !resource.path.every((part: string): boolean => !!part))
        return deliveryFailure("An unqualified resource is outside the selected occurrence.", ["resources", i]);
      const value: typeof resource.value = resource.value;
      if (typeof value === "string") bytes += new TextEncoder().encode(value).length;
      else if (typeof value === "boolean") bytes += 1;
      else if (value instanceof Uint8Array) bytes += value.byteLength;
      else {
        if (!value.every(Number.isFinite)) return deliveryFailure("A static resource has nonfinite values.");
        bytes += value.length * Float64Array.BYTES_PER_ELEMENT;
      }
      if (bytes > limits.captureBytes) return deliveryFailure("Static resources exceed the capture budget.");
    }
    const captures: IDeliveryCapture[] = [];
    let used: number = 0;
    let samples: number = 0;
    for (const span of spans) {
      const count: number = span.clip?.channels?.length ?? 0;
      const captured: IFilmResult<IDeliveryCapture> = captureDelivery(span, bindings.slice(used, used + count),
        limits.samples - samples, limits.captureBytes - bytes, options);
      if (!captured.success) return captured;
      samples += captured.value.samples;
      bytes += captured.value.bytes;
      used += count;
      captures.push(captured.value);
    }
    if (used !== bindings.length || (!used && !resources.length)) return deliveryFailure("Unmatched or empty delivery bindings.");
    const channels: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
    const narrowed: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
    for (const capture of captures)
      for (const channel of capture.channels) {
        channels.push(channel);
        narrowed.push(capture.snapshot ? channel : { ...channel, times: channel.times.map(Math.fround),
          values: channel.values.map((row): number[] => row.map(Math.fround)) });
      }
    const measured: ReturnType<typeof measureDelivery> = measureDelivery({ resources, channels },
      { resources, channels: narrowed }, captures, options, outcomes);
    if (!measured.success) return measured;
    const plan: DeliveryPlan = new DeliveryPlan(owner, captures, resources, structuredClone(outcomes),
      structuredClone({ budgets: options.budgets, allow: options.allow }), digest, measured.value.outcomes);
    return { success: true, value: plan };
  }
  return {
    planDelivery(input): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
      try {
        return planDelivery(input);
      } catch (error) {
        return deliveryFailure(error instanceof Error ? error.message : "The generation could not be captured.");
      }
    },
    assessDelivery(plan, decoded): ReturnType<IAutoMovieCompilerFilm["assessDelivery"]> {
      if (!(plan instanceof DeliveryPlan)) return deliveryFailure("Unknown delivery plan.");
      try {
        return plan.assess(owner, decoded, digest);
      } catch (error) {
        return deliveryFailure(error instanceof Error ? error.message : "The decoded content is unavailable.");
      }
    },
  };
}
