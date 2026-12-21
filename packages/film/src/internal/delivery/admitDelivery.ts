import type {
  AutoMovieExportFeature,
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportSelection,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliveryAdmissionInput } from "./IDeliveryAdmissionInput";
import { deliveryTrackError } from "./deliveryTrackError";

/**
 * Admit an export generation's request operands, coordinate basis, units,
 * revision, byte budget, scoped grants, and conversion error-budget evidence
 * inside `@automovie/film` without serializing output bytes.
 */
export function admitDelivery(
  input: IDeliveryAdmissionInput,
): IAutoMovieResult<
  IAutoMovieExportReport,
  IAutoMovieExportError,
  IAutoMovieExportReport
> {
  const { request, capture, resources, outcomes, localTracks = false } = input;
  const errors: IAutoMovieExportError[] = [];

  validateRequest(request, errors);
  const { budgets, grants } = preparePolicy(request, errors);

  if (capture !== null) {
    if (capture.basis !== "right-handed-y-up")
      errors.push(
        deliveryTrackError(
          "binding",
          "capture.basis",
          capture.basis,
          "Right-handed Y-up metres",
          "The provider has not normalized the source coordinates and units.",
          "Normalize at ingestion before acquiring an export generation.",
        ),
      );
    if (capture.metersPerUnit !== 1)
      errors.push(
        deliveryTrackError(
          "binding",
          "capture.metersPerUnit",
          capture.metersPerUnit,
          "One metre per unit",
          "The provider has not normalized the source units.",
          "Normalize units before capture.",
        ),
      );
    if (capture.revision !== request.revision)
      errors.push(
        deliveryTrackError(
          "revision",
          "revision",
          capture.revision,
          "The requested revision",
          "The provider returned another generation.",
          "Reacquire the exact requested generation.",
        ),
      );
    if (
      !Number.isSafeInteger(capture.captureBytes) ||
      capture.captureBytes < 0 ||
      capture.captureBytes > request.limits.captureBytes
    )
      errors.push(
        deliveryTrackError(
          "capacity",
          "captureBytes",
          capture.captureBytes,
          "Capture within the synchronous byte budget",
          "The capture size is invalid or excessive.",
          "Pin immutable inputs or reduce the selection.",
        ),
      );

    checkOutcomes(budgets, grants, outcomes, errors, localTracks);
  }

  const report: IAutoMovieExportReport = {
    request,
    capture:
      capture === null
        ? null
        : {
            revision: capture.revision,
            basis: capture.basis,
            metersPerUnit: capture.metersPerUnit,
            captureBytes: capture.captureBytes,
            production: capture.production,
          },
    resources: [...resources],
    outcomes: [...outcomes],
  };

  if (errors.length > 0) return { success: false, value: report, errors };
  return { success: true, value: report };
}

function indexUnique<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  path: string,
  errors: IAutoMovieExportError[],
): Map<string, T> {
  const map: Map<string, T> = new Map();
  for (const [index, item] of items.entries()) {
    const key: string = keyOf(item);
    if (key.length === 0 || map.has(key))
      errors.push(
        deliveryTrackError(
          "identity",
          `${path}[${index}]`,
          key,
          "A unique nonempty identifier",
          "The list contains an empty or duplicate entry.",
          "Give each entry one distinct identifier.",
        ),
      );
    else map.set(key, item);
  }
  return map;
}

function validateRequest(
  request: IAutoMovieExportRequest,
  errors: IAutoMovieExportError[],
): void {
  for (const limit of ["captureBytes", "outputBytes", "samples"] as const) {
    const value: number = request.limits[limit];
    if (!Number.isSafeInteger(value) || value <= 0)
      errors.push(
        deliveryTrackError(
          "capacity",
          `limits.${limit}`,
          value,
          "A positive safe integer",
          "This limit cannot bound capture or delivery.",
          "Specify a positive integral limit.",
        ),
      );
  }
  requireIdentity(request.revision, "revision", errors);
  requireIdentity(request.target.recipient, "target.recipient", errors);
  const penumbra: number | undefined = request.target.spotPenumbra;
  if (penumbra !== undefined) {
    const validPenumbra: boolean = penumbra > 0 && penumbra <= 1;
    if (!validPenumbra)
      errors.push(
        deliveryTrackError(
          "policy",
          "target.spotPenumbra",
          penumbra,
          "A positive transition fraction at most one",
          "The transition does not fit the cone.",
          "Specify a fraction of the outer cone angle.",
        ),
      );
  }

  if (request.type === "production") {
    requireIdentity(request.production, "production", errors);
    const evaluation = request.evaluation;
    const start: number =
      evaluation.type === "frame" ? evaluation.frame : evaluation.start;
    const end: number =
      evaluation.type === "frame" ? start + 1 : evaluation.end;
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      start >= end
    )
      pushInterval("evaluation", start, errors);
    return;
  }

  if (request.type === "model") requireIdentity(request.model, "model", errors);
  else requireIdentity(request.scene, "scene", errors);

  if (request.type === "selection") {
    if (request.placements.length === 0) pushEmpty("placements", errors);
    indexUnique(
      request.placements,
      (item: IAutoMovieExportSelection.IPlacement): string => item.id,
      "placements",
      errors,
    );
    for (const [index, placement] of request.placements.entries()) {
      if (placement.parts === null) continue;
      const path: string = `placements[${index}].parts`;
      if (placement.parts.length === 0) pushEmpty(path, errors);
      else indexUnique(placement.parts, (id: string): string => id, path, errors);
    }
  }

  const evaluation = request.evaluation;
  if (evaluation.type === "snapshot") {
    requireIdentity(evaluation.clip, "evaluation.clip", errors);
    const validSeconds: boolean =
      evaluation.seconds >= 0 && evaluation.seconds < Infinity;
    if (!validSeconds)
      pushInterval("evaluation.seconds", evaluation.seconds, errors);
  } else if (evaluation.type === "clips") {
    if (evaluation.clips.length === 0) pushInterval("evaluation.clips", 0, errors);
    indexUnique(
      evaluation.clips,
      (clip: IAutoMovieExportClips.IClip): string => clip.name ?? clip.id,
      "evaluation.clips",
      errors,
    );
    for (const [index, clip] of evaluation.clips.entries()) {
      const path: string = `evaluation.clips[${index}]`;
      if (clip.name !== undefined) requireIdentity(clip.id, `${path}.id`, errors);
      const validSpan: boolean =
        clip.start >= 0 && clip.start < clip.end && clip.end < Infinity;
      if (!validSpan) pushInterval(path, clip.id, errors);
    }
  }
}

function preparePolicy(
  options: IAutoMovieExportOptions,
  errors: IAutoMovieExportError[],
): {
  readonly budgets: Map<
    AutoMovieExportFeature,
    IAutoMovieExportOptions.IBudget[]
  >;
  readonly grants: Map<string, IAutoMovieExportOptions.IGrant>;
} {
  const required: Map<string, string> = indexUnique(
    options.required,
    (feature: string): string => feature,
    "required",
    errors,
  );
  indexUnique(
    options.target.extensions,
    (id: string): string => id,
    "target.extensions",
    errors,
  );
  const budgets: Map<string, IAutoMovieExportOptions.IBudget> = indexUnique(
    options.budgets,
    (budget: IAutoMovieExportOptions.IBudget): string =>
      JSON.stringify([budget.feature, budget.metric]),
    "budgets",
    errors,
  );
  const grants: Map<string, IAutoMovieExportOptions.IGrant> = indexUnique(
    options.allow,
    (grant: IAutoMovieExportOptions.IGrant): string =>
      JSON.stringify([grant.feature, grant.loss, grant.source]),
    "allow",
    errors,
  );
  const grouped: Map<AutoMovieExportFeature, IAutoMovieExportOptions.IBudget[]> =
    new Map();
  for (const [index, budget] of options.budgets.entries()) {
    const validMaximum: boolean = budget.maximum >= 0 && budget.maximum < Infinity;
    if (!validMaximum)
      errors.push(
        deliveryTrackError(
          "policy",
          `budgets[${index}].maximum`,
          budget.maximum,
          "A finite nonnegative absolute error",
          "The threshold is invalid.",
          "Specify a maximum in the declared metric's unit.",
        ),
      );
  }
  for (const budget of budgets.values()) {
    const group = grouped.get(budget.feature);
    if (group === undefined) grouped.set(budget.feature, [budget]);
    else group.push(budget);
  }
  for (const [index, grant] of options.allow.entries())
    if (grant.loss === "unsupported" && required.has(grant.feature))
      errors.push(
        deliveryTrackError(
          "policy",
          `allow[${index}]`,
          grant.feature,
          "A required feature cannot be omitted.",
          "The omission grant contradicts a requirement.",
          "Remove the omission grant or change the delivery requirement.",
        ),
      );
  return { budgets: grouped, grants };
}

function checkOutcomes(
  budgets: Map<AutoMovieExportFeature, IAutoMovieExportOptions.IBudget[]>,
  grants: Map<string, IAutoMovieExportOptions.IGrant>,
  outcomes: readonly IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  localTracks: boolean,
): void {
  for (const outcome of outcomes) {
    const { feature, status, source, evidence, destination } = outcome;
    const path: string = JSON.stringify(source);
    if ((destination === null) !== (status === "unsupported") || evidence.length === 0)
      errors.push(
        deliveryTrackError(
          "policy",
          path,
          feature,
          "A destination for every represented feature and explicit evidence for all outcomes",
          "The conversion decision is incomplete.",
          "Supply the planned address and evidence.",
        ),
      );
    if (
      status !== "preserved" &&
      !grants.has(JSON.stringify([feature, status, source])) &&
      !grants.has(JSON.stringify([feature, status, null]))
    )
      errors.push(
        deliveryTrackError(
          "loss",
          path,
          status,
          `Permission to convert ${feature} as ${status}`,
          "This conversion loss was not permitted.",
          "Grant the loss for this source or preserve the feature.",
        ),
      );
    const seen: Map<string | null, (typeof evidence)[number] | null> = new Map();
    for (const entry of evidence) {
      const validMeasured: boolean =
        entry.type !== "measured" ||
        (entry.maximum >= 0 &&
          entry.maximum < Infinity &&
          entry.witness.length > 0 &&
          (entry.bound === null ||
            (entry.bound >= entry.maximum && entry.bound < Infinity)));
      if (seen.has(entry.metric) || !validMeasured) {
        errors.push(
          deliveryTrackError(
            "policy",
            path,
            entry.metric,
            "A unique residual with a consistent witness and bound",
            "The evidence conflicts with itself.",
            "Recompute evidence over the same domain.",
          ),
        );
        seen.set(entry.metric, null);
      } else seen.set(entry.metric, entry);
    }
    for (const budget of budgets.get(feature) ?? []) {
      if (
        localTracks &&
        feature === "animation" &&
        evidence.length === 1 &&
        evidence[0]!.type === "measured" &&
        budget.metric !== evidence[0]!.metric &&
        (budget.metric === "position-m" ||
          budget.metric === "angle-rad" ||
          budget.metric === "scale" ||
          budget.metric === "weight" ||
          budget.metric === "linear-rgb" ||
          budget.metric === "intensity-cd" ||
          budget.metric === "illuminance-lux")
      )
        continue;
      const metric = seen.get(budget.metric);
      if (metric === null) continue;
      const value: number | null =
        metric?.type !== "measured"
          ? null
          : budget.coverage === "continuous"
            ? metric.bound
            : metric.maximum;
      if (value === null || value > budget.maximum || status === "unsupported")
        errors.push(
          deliveryTrackError(
            "loss",
            path,
            value,
            `${budget.coverage} ${budget.metric} at most ${budget.maximum}`,
            "The delivery does not establish the required error bound.",
            "Provide adequate evidence or preserve the original representation.",
          ),
        );
    }
  }
}

function requireIdentity(
  value: string,
  path: string,
  errors: IAutoMovieExportError[],
): void {
  if (value.length === 0)
    errors.push(
      deliveryTrackError(
        "identity",
        path,
        value,
        "A nonempty identifier",
        "The request has no identity at this address.",
        "Name the requested record.",
      ),
    );
}

function pushEmpty(path: string, errors: IAutoMovieExportError[]): void {
  errors.push(
    deliveryTrackError(
      "binding",
      path,
      "",
      "A nonempty selection",
      "No subject was selected.",
      "Choose one or more records.",
    ),
  );
}

function pushInterval(
  path: string,
  value: string | number,
  errors: IAutoMovieExportError[],
): void {
  errors.push(
    deliveryTrackError(
      "interval",
      path,
      value,
      "A valid instant or positive span",
      "The evaluation is empty or unrepresentable.",
      "Use nonnegative finite times or nonnegative integer frame indices.",
    ),
  );
}
