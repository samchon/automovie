import { AutoMovieGeometryText } from "@automovie/geometry";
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

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryAdmissionInput } from "./IDeliveryAdmissionInput";
import { deliveryTrackError } from "./deliveryTrackError";

/**
 * Judge an export generation's request operands, coordinate basis, units,
 * revision, byte budget, scoped grants, and conversion error-budget evidence
 * inside `@automovie/film` without serializing output bytes.
 *
 * What the delivery can go on with is told in the warnings. Fail only where
 * no file can come of the request: a limit that bounds nothing, an empty
 * selection or interval, another revision or a capture over its own limit.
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
  const warnings: IAutoMovieExportError[] = [];

  validateRequest(request, errors, warnings);
  const { budgets, grants } = preparePolicy(request, warnings);

  if (capture !== null) {
    if (capture.basis !== "right-handed-y-up")
      warnings.push(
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
      warnings.push(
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

    checkOutcomes(budgets, grants, outcomes, warnings, localTracks);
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

  if (errors.length > 0)
    return { success: false, value: report, errors: [...errors, ...warnings] };
  return {
    success: true,
    value: report,
    ...(warnings.length ? { warnings } : {}),
  };
}

function indexUnique<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  path: string,
  errors: IAutoMovieExportError[],
): Map<string, T> {
  const map: Map<string, T> = new Map();
  const invalid: Set<string> = new Set();
  for (const item of items) {
    const key: string = keyOf(item);
    // The first record of a name stands. The delivery uses the same one.
    if (key.length === 0 || map.has(key)) invalid.add(key);
    else map.set(key, item);
  }
  for (const key of Array.from(invalid).sort(
    AutoMovieGeometryText.compareCodeUnits,
  )) {
    errors.push(
      deliveryTrackError(
        "identity",
        path,
        key,
        "A unique nonempty identifier",
        "The list contains an empty or duplicate entry.",
        "Give each entry one distinct identifier.",
      ),
    );
  }
  return map;
}

function sameSourcePath(
  a: readonly string[] | null,
  b: readonly string[] | null,
): boolean {
  if (a === null || b === null) return a === b;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function validateRequest(
  request: IAutoMovieExportRequest,
  errors: IAutoMovieExportError[],
  warnings: IAutoMovieExportError[],
): void {
  for (const limit of ["captureBytes", "outputBytes", "samples"] as const) {
    const value: number | undefined = request.limits[limit];
    if (limit === "samples" && value === undefined) continue;
    if (!Number.isSafeInteger(value) || value! <= 0)
      errors.push(
        deliveryTrackError(
          "capacity",
          `limits.${limit}`,
          value ?? null,
          "A positive safe integer",
          "This limit cannot bound capture or delivery.",
          "Specify a positive integral limit.",
        ),
      );
  }
  requireIdentity(request.revision, "revision", warnings);
  requireIdentity(request.target.recipient, "target.recipient", warnings);
  const penumbra: number | undefined = request.target.spotPenumbra;
  if (penumbra !== undefined) {
    const validPenumbra: boolean = penumbra > 0 && penumbra <= 1;
    if (!validPenumbra)
      warnings.push(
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
    requireIdentity(request.production, "production", warnings);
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

  if (request.type === "model")
    requireIdentity(request.model, "model", warnings);
  else requireIdentity(request.scene, "scene", warnings);

  if (request.type === "selection") {
    if (request.placements.length === 0) pushEmpty("placements", errors);
    indexUnique(
      request.placements,
      (item: IAutoMovieExportSelection.IPlacement): string => item.id,
      "placements",
      warnings,
    );
    for (const [index, placement] of request.placements.entries()) {
      if (placement.parts === null) continue;
      const path: string = `placements[${index}].parts`;
      if (placement.parts.length === 0) pushEmpty(path, warnings);
      else indexUnique(placement.parts, (id: string): string => id, path, warnings);
    }
  }

  const evaluation = request.evaluation;
  if (evaluation.type === "snapshot") {
    requireIdentity(evaluation.clip, "evaluation.clip", warnings);
    const validSeconds: boolean = evaluation.seconds >= 0;
    if (!validSeconds)
      pushInterval("evaluation.seconds", evaluation.seconds, warnings);
  } else if (evaluation.type === "clips") {
    if (evaluation.clips.length === 0)
      pushInterval("evaluation.clips", 0, warnings);
    indexUnique(
      evaluation.clips,
      (clip: IAutoMovieExportClips.IClip): string => clip.name ?? clip.id,
      "evaluation.clips",
      warnings,
    );
    for (const [index, clip] of evaluation.clips.entries()) {
      const path: string = `evaluation.clips[${index}]`;
      if (clip.name !== undefined)
        requireIdentity(clip.id, `${path}.id`, warnings);
      const validSpan: boolean = clip.start >= 0 && clip.start < clip.end;
      if (!validSpan) pushInterval(path, clip.id, warnings);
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
  readonly grants: readonly IAutoMovieExportOptions.IGrant[];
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

  const budgetsByFeature: Map<
    AutoMovieExportFeature,
    Map<string, IAutoMovieExportOptions.IBudget>
  > = new Map();
  const duplicateBudgets: Map<AutoMovieExportFeature, Set<string>> = new Map();
  for (const budget of options.budgets) {
    let featureBudgets = budgetsByFeature.get(budget.feature);
    if (featureBudgets === undefined) {
      featureBudgets = new Map();
      budgetsByFeature.set(budget.feature, featureBudgets);
    }
    if (featureBudgets.has(budget.metric)) {
      let dup = duplicateBudgets.get(budget.feature);
      if (dup === undefined) {
        dup = new Set();
        duplicateBudgets.set(budget.feature, dup);
      }
      dup.add(budget.metric);
    } else featureBudgets.set(budget.metric, budget);
  }
  for (const [feature, metrics] of duplicateBudgets.entries()) {
    for (const metric of Array.from(metrics).sort(
      AutoMovieGeometryText.compareCodeUnits,
    )) {

      errors.push(
        deliveryTrackError(
          "identity",
          "budgets",
          `${feature}:${metric}`,
          "A unique budget per feature and metric",
          "The list contains a duplicate budget entry.",
          "Specify at most one budget per feature and metric.",
        ),
      );
    }
  }

  const uniqueGrants: IAutoMovieExportOptions.IGrant[] = [];
  const duplicateGrantKeys: IAutoMovieExportOptions.IGrant[] = [];
  for (const grant of options.allow) {
    const existingIndex: number = uniqueGrants.findIndex(
      (existing: IAutoMovieExportOptions.IGrant): boolean =>
        existing.feature === grant.feature &&
        existing.loss === grant.loss &&
        sameSourcePath(existing.source, grant.source),
    );
    if (existingIndex >= 0) {
      const alreadyMarked: boolean = duplicateGrantKeys.some(
        (existing: IAutoMovieExportOptions.IGrant): boolean =>
          existing.feature === grant.feature &&
          existing.loss === grant.loss &&
          sameSourcePath(existing.source, grant.source),
      );
      if (!alreadyMarked) duplicateGrantKeys.push(grant);
    } else {
      uniqueGrants.push(grant);
    }
  }
  for (const duplicate of duplicateGrantKeys) {

    errors.push(
      deliveryTrackError(
        "identity",
        "allow",
        duplicate.feature,
        "A unique permission grant",
        "The list contains a duplicate permission grant.",
        "Remove the duplicate permission entry.",
      ),
    );
  }

  const grouped: Map<AutoMovieExportFeature, IAutoMovieExportOptions.IBudget[]> =
    new Map();
  for (const [index, budget] of options.budgets.entries()) {
    const validMaximum: boolean = budget.maximum >= 0;
    if (!validMaximum)
      errors.push(
        deliveryTrackError(
          "policy",
          `budgets[${index}].maximum`,
          budget.maximum,
          "A nonnegative absolute error",
          "The threshold is invalid.",
          "Specify a maximum in the declared metric's unit.",
        ),
      );
  }
  for (const [feature, metricMap] of budgetsByFeature.entries()) {
    grouped.set(feature, [...metricMap.values()]);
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
  return { budgets: grouped, grants: uniqueGrants };
}

function checkOutcomes(
  budgets: Map<AutoMovieExportFeature, IAutoMovieExportOptions.IBudget[]>,
  grants: readonly IAutoMovieExportOptions.IGrant[],
  outcomes: readonly IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  localTracks: boolean,
): void {
  for (const outcome of outcomes) {
    const { feature, status, source, evidence, destination } = outcome;
    const path: string = JSON.stringify(source);
    if (
      (destination ===
      null) !== (status ===
      "unsupported") ||
      evidence.length === 0
    )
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
    const permitted: boolean =
      status === "preserved" ||
      grants.some(
        (grant: IAutoMovieExportOptions.IGrant): boolean =>
          grant.feature === feature &&
          grant.loss === status &&
          (grant.source === null || sameSourcePath(grant.source, source)),
      );
    if (!permitted)
      errors.push(
        deliveryTrackError(
          "loss",
          path,
          feature,
          `An explicit ${status} grant`,
          "This conversion loss was not permitted.",
          "Grant the loss for this source or preserve the feature.",
        ),
      );
    const seen: Map<string | null, (typeof evidence)[number] | null> = new Map();
    for (const entry of evidence) {
      const validMeasured: boolean =
        entry.type !== "measured" ||
        (entry.maximum >= 0 &&
          entry.witness.length > 0 &&
          (entry.bound === null || entry.bound >= entry.maximum));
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
        Object.values(DELIVERY_PROPERTIES).some(({ metrics }): boolean => metrics.includes(budget.metric))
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
      "Use nonnegative times or nonnegative integer frame indices.",
    ),
  );
}
