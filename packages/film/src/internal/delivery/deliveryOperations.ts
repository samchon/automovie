import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerRequest,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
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
import { meshDelivery } from "./meshDelivery";
import { modelMeshes } from "./modelMeshes";
import { placeSurfaceSwitch } from "./placeSurfaceSwitch";
import { shareSurfaceTolerance } from "./shareSurfaceTolerance";
import { simplifySurfaceMotion } from "./simplifySurfaceMotion";

export function deliveryOperations(
  request: Pick<IAutoMovieCompilerRequest, "model">,
  clock: IAutoMovieFilmFrameClock,
): Pick<IAutoMovieCompilerFilm, "planDelivery" | "admitDelivery"> &
  Required<
    Pick<
      IAutoMovieCompilerFilm,
      | "simplifySurfaceMotion"
      | "placeSurfaceSwitch"
      | "holdDeliveryClip"
      | "shareSurfaceTolerance"
    >
  > {
  function planDelivery(
    input: IAutoMovieFilmDeliveryPlan.IRequest,
  ): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
    const options: Omit<IAutoMovieExportOptions, "revision"> = input.type === "generation"
      ? input.request
      : input;
    const { limits } = options;
    const readable: number = limits.samples ?? Number.MAX_SAFE_INTEGER;
    if (
      ![readable, limits.captureBytes, limits.outputBytes].every((
      n: number,
    ): boolean => Number.isSafeInteger(n) && n > 0)
    )
      return deliveryFailure("Invalid output, sample or capture limits.", ["limits"], "capacity");
    let resources: readonly IAutoMovieFilmDeliveryPlan.IResource[];
    let bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[] = [];
    let spans: readonly IDeliverySpan[];
    let outcomes: readonly IAutoMovieExportOutcome[] = [];
    /** What is wrong in a subject that is delivered as far as it goes. */
    const lacks: IAutoMovieCompilerLocated<IAutoMovieExportError>[] = [];
    function lack(...problem: Parameters<typeof deliveryFailure>): void {
      lacks.push(...deliveryFailure(...problem).errors);
    }
    function named(id: string): string {
      if (!id)
        lack('The object has no name. It is written as "object".', [input.type], "identity");
      return id || "object";
    }
    const studies = input.type === "generation" ? (input.influences ?? []) : [];
    if (input.type === "generation") {
      const { generation } = input;
      if (generation.revision !== input.request.revision)
        return deliveryFailure("The generation revision changed.", ["revision"], "revision", generation.revision);
      const bytes: number = generation.captureBytes;
      if (
        !Number.isSafeInteger(bytes) ||
        bytes < 0 ||
        bytes > limits.captureBytes
      )
        return deliveryFailure("The acquired generation exceeds its capture reservation.", ["limits.captureBytes"], "capacity", bytes);
      const resolved: IDeliverySpan[] | null = deliverySpans(
        input.request,
        generation,
        clock,
      );
      if (!resolved)
        return deliveryFailure("Missing or ambiguous source occurrence, interval or clip.", ["evaluation"], "interval");
      spans = resolved;
      bindings = input.bindings;
      outcomes = generation.outcomes;
      resources = input.resources;
    } else if (
      input.type === "meshes" ||
      (input.type === "model" &&
      input.evaluation.type === "rest")
    ) {
      let entryId: string;
      let flat: ReturnType<typeof meshDelivery>;
      if (input.type === "meshes") {
        entryId = named(input.id);
        flat = meshDelivery({ ...input, id: entryId });
      } else {
        const rest = request.model.product(input.model, { type: "scene" });
        for (const cause of rest.success ? [] : rest.errors)
          lack(cause.reason, ["model", ...cause.segments], "identity", input.model.key);
        if (rest.value === null)
          return { success: false, value: null, errors: lacks };
        entryId = named(rest.value.id);
        const meshes: ReturnType<typeof modelMeshes> = modelMeshes(rest.value);
        for (const reason of meshes.lacks) lack(reason, ["model", "parts"]);
        flat =
          meshDelivery(meshes, { base: [entryId, "model", entryId], frame: "joint", mesh: "part" });
      }
      for (const reason of flat.lacks) lack(reason, [input.type]);
      if (!flat.resources.length) return { success: false, value: null,
        errors: lacks.length ? lacks : deliveryFailure("The subject holds no mesh.", [input.type]).errors };
      for (const feature of options.required)
        if (!flat.features.has(feature))
          lack("The static delivery does not supply this required feature.", ["required"], "loss", feature);
      resources = flat.resources;
      spans =
        [{ entryId, clip: null, localStart: 0, localEnd: 0, origin: 0, output: [0, 0], source: null }];
    } else return deliveryFailure("This subject requires a pinned generation with resolved destination bindings.");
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
    if (!influences) lack("Invalid palette, node hierarchy or packed influence. The skin is written and its reduction is not measured.",
      ["influences"]);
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
