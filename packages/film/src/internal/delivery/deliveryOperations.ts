import type {
  AutoMovieFilmFindingKind, IAutoMovieCompilerFilm, IAutoMovieCompilerLocated, IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest, IAutoMovieExportError, IAutoMovieExportOptions, IAutoMovieExportOutcome, IAutoMovieFilmDeliveryPlan, IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { DeliveryPlan } from "./DeliveryPlan";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliverySpan } from "./IDeliverySpan";
import { admitDelivery } from "./admitDelivery";
import { captureDelivery } from "./captureDelivery";
import { deliveryFailure } from "./deliveryFailure";
import { deliverySpans } from "./deliverySpans";
import { garmentMeshes } from "./garmentMeshes";
import { measureDeliveryInfluences } from "./measureDeliveryInfluences";
import { measureDelivery } from "./measureDelivery";
import { meshDelivery } from "./meshDelivery";
import { modelMeshes } from "./modelMeshes";

export function deliveryOperations(request: IAutoMovieCompilerRequest, clock: IAutoMovieFilmFrameClock, owner: object):
  Pick<IAutoMovieCompilerFilm, "planDelivery" | "assessDelivery"> & {
    admitDelivery: NonNullable<IAutoMovieCompilerFilm["admitDelivery"]>;
  } {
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
      return deliveryFailure("Invalid output, sample or capture limits.", ["limits"], "capacity");
    let resources: readonly IAutoMovieFilmDeliveryPlan.IResource[];
    let bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[] = [];
    let spans: readonly IDeliverySpan[];
    let outcomes: readonly IAutoMovieExportOutcome[] = [];
    /** What is wrong in a model that is delivered as it is drawn. */
    const lacks: IAutoMovieCompilerLocated<IAutoMovieExportError>[] = [];
    const studies = input.type === "generation" ? input.influences ?? [] : [];
    if (input.type === "generation") {
      const { generation } = input;
      if (generation.revision !== input.request.revision || generation.metersPerUnit !== 1 ||
        generation.basis !== "right-handed-y-up") return deliveryFailure("The generation revision, units or basis changed.",
          ["revision"], "revision", generation.revision);
      const bytes: number = generation.captureBytes;
      if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes > limits.captureBytes)
        return deliveryFailure("The acquired generation exceeds its capture reservation.", ["limits.captureBytes"], "capacity", bytes);
      const resolved: IDeliverySpan[] | null = deliverySpans(input.request, generation, clock);
      if (!resolved) return deliveryFailure("Missing or ambiguous source occurrence, interval or clip.", ["evaluation"], "interval");
      spans = resolved;
      bindings = input.bindings;
      outcomes = generation.outcomes;
      resources = input.resources;
      for (const outcome of outcomes)
        if (outcome.status !== "preserved" && !options.allow.some((grant): boolean =>
          grant.feature === outcome.feature && grant.loss === outcome.status && (grant.source === null ||
            (grant.source.length === outcome.source.length && grant.source.every((part, i): boolean => part === outcome.source[i])))))
          return deliveryFailure("An upstream loss has no matching authorization.", outcome.source, "loss", outcome.feature);
    } else if (input.type === "meshes" || input.type === "garment" || (input.type === "model" && input.evaluation.type === "rest")) {
      let entryId: string;
      let flat: ReturnType<typeof meshDelivery>;
      if (input.type === "meshes") {
        entryId = input.id;
        flat = meshDelivery(input);
      } else if (input.type === "garment") {
        entryId = input.cut.name;
        const meshes: ReturnType<typeof garmentMeshes> = garmentMeshes(input.cut);
        if (!meshes) return deliveryFailure("The garment needs one valid cut outline per panel.", ["cut", "outlines"]);
        flat = meshDelivery(meshes, { base: [entryId, "garment", entryId], frame: "frame", mesh: "panel" });
      } else {
        const rest = request.model.product(input.model, { type: "scene" });
        for (const cause of rest.success ? [] : rest.errors)
          lacks.push(...deliveryFailure(cause.reason, ["model", ...cause.segments], "identity", input.model.key).errors);
        if (rest.value === null) return { success: false, value: null, errors: lacks };
        entryId = rest.value.id;
        const meshes: ReturnType<typeof modelMeshes> = modelMeshes(rest.value);
        flat = typeof meshes === "string" ? meshes :
          meshDelivery(meshes, { base: [entryId, "model", entryId], frame: "joint", mesh: "part" });
      }
      if (typeof flat === "string") return deliveryFailure(flat, [input.type]);
      for (const feature of options.required)
        if (!flat.features.has(feature))
          return deliveryFailure("The static delivery does not supply this required feature.", ["required"], "loss", feature);
      resources = flat.resources;
      spans = [{ entryId, clip: null, localStart: 0, localEnd: 0, origin: 0, output: [0, 0], source: null }];
    } else return deliveryFailure("This subject requires a pinned generation with resolved destination bindings.");
    const ids: Set<string> = new Set(spans.map((item: IDeliverySpan): string => item.entryId));
    for (const [i, resource] of resources.entries()) {
      if (!ids.has(resource.path[0]!) || !resource.property || !resource.path.every((part: string): boolean => !!part))
        return deliveryFailure("An unqualified resource is outside the selected occurrence.", ["resources", i]);
      // Destination records and streams belong to the writer's output budget.
      // The generation has already charged the detached source at acquisition.
    }
    const captures: IDeliveryCapture[] = [];
    let used: number = 0;
    let samples: number = 0;
    for (const span of spans) {
      const count: number = span.clip?.channels?.length ?? 0;
      const captured: ReturnType<typeof captureDelivery> = captureDelivery(span, bindings.slice(used, used + count),
        limits.samples - samples, options, studies.some((study): boolean =>
          study.document === (span.source ? span.entryId : spans[0]!.entryId)), samples);
      if (!captured.success) return { ...captured, value: structuredClone(outcomes) };
      samples += captured.value.samples;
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
    const projected = resources.map((item): IAutoMovieFilmDeliveryPlan.IResource =>
      item.property.startsWith("attributes/") && Array.isArray(item.value)
        ? { ...item, value: item.value.map(Math.fround) } : item);
    const measured: ReturnType<typeof measureDelivery> = measureDelivery({ resources, channels },
      { resources: projected, channels: narrowed }, captures, options, outcomes);
    if (!measured.success && (!studies.length || !measured.value)) return measured;
    const influences: ReturnType<typeof measureDeliveryInfluences> = studies.length
      ? measureDeliveryInfluences(studies, resources, captures) : [];
    if (!measured.success) {
      // A rejected curve still has measured poses. Preserve the spatial
      // reduction evidence without sampling the source again.
      if (!influences?.length || !measured.value) return measured;
      const observations: IAutoMovieExportOutcome[] = influences.map((item, index) => ({
        source: ["influences", String(index)], destination: null, feature: "influences",
        status: item.type === "measured" && item.maximum === 0 ? "preserved" : "approximated",
        evidence: [item],
      }));
      return { ...measured, value: [...measured.value, ...observations] };
    }
    if (!influences) return { ...deliveryFailure("Invalid palette, node hierarchy or packed influence.", ["influences"]),
      value: structuredClone(measured.value.outcomes) };
    const plan: DeliveryPlan = new DeliveryPlan(owner, captures, resources, outcomes,
      { budgets: options.budgets, allow: options.allow }, digest, measured.value.outcomes, influences);
    return { success: true, value: plan, ...(lacks.length ? { warnings: lacks } : {}) };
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
      if (!(plan instanceof DeliveryPlan)) return deliveryFailure("Unknown delivery plan.", ["plan"], "identity");
      try {
        return plan.assess(owner, decoded, digest);
      } catch (error) {
        return deliveryFailure(error instanceof Error ? error.message : "The decoded content is unavailable.");
      }
    },
    admitDelivery(
      input: IAutoMovieCompilerFilm.IDeliveryAdmission,
    ): ReturnType<NonNullable<IAutoMovieCompilerFilm["admitDelivery"]>> {
      return admitDelivery(input);
    },
  };
}
