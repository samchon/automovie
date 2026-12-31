import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigForm,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { modelForms } from "../model-form/modelForms";
import { FORM_SAMPLE_LIMIT } from "./FORM_SAMPLE_LIMIT";
import { prepareFormSamples } from "./prepareFormSamples";
import { sampleRigForm } from "./sampleRigForm";

/**
 * Prepare a lazy, bounded-cache solid evaluator for one link carrying one or
 * more changing {@link IAutoMovieRigForm} entries.
 *
 * Unread links build zero solids. Each distinct clamped control value builds
 * once and caches the resulting immutable solid array (up to a bounded LRU cap)
 * so repeated queries for the same control values return the exact same array
 * reference. A failed intermediate shape build reports its findings through
 * `onFindings` and emits an invalid sentinel solid so downstream clearance
 * proofs never silently treat a removed solid as clear.
 */
export function prepareRigFormEvaluator<Solid extends IAutoMovieRigSolid>(
  restSolids: readonly Solid[],
  forms: readonly IAutoMovieRigForm[],
  options?: {
    readonly selectedIds?: ReadonlySet<string>;
    readonly buildForms?: typeof modelForms;
    readonly maxCached?: number;
    readonly onFindings?: (report: {
      readonly form: IAutoMovieRigForm;
      readonly value: number;
      readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
      readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
    }) => void;
  },
): (readChannel: (id: string) => number) => readonly (Solid | IAutoMoviePhysicalShape)[] {
  type Built = readonly (Solid | IAutoMoviePhysicalShape)[];
  const selectedIds = options?.selectedIds;
  const buildForms = options?.buildForms ?? modelForms;
  const maxCached: number =
    options?.maxCached !== undefined && Number.isSafeInteger(options.maxCached) && options.maxCached > 0
      ? options.maxCached
      : FORM_SAMPLE_LIMIT;
  const onFindings = options?.onFindings;

  const replaced: Set<string> = new Set();
  const activeForms: IAutoMovieRigForm[] = [];
  for (const form of forms) {
    const relevant: boolean =
      selectedIds === undefined ||
      form.replace.some((id) => selectedIds.has(id)) ||
      selectedIds.has(form.solidId);
    if (!relevant) continue;
    activeForms.push(form);
    for (const id of form.replace) replaced.add(id);
  }
  const staticSolids: readonly Solid[] = restSolids.filter(
    (solid) =>
      !replaced.has(solid.id) &&
      (selectedIds === undefined || selectedIds.has(solid.id)),
  );
  if (activeForms.length === 0) {
    return () => staticSolids;
  }

  type Report = Parameters<NonNullable<typeof onFindings>>[0];
  interface ISample {
    readonly value: number;
    readonly solids: Built;
    readonly report?: Report;
  }

  // A changed channel invalidates only the forms it drives. Store findings
  // with each shape so an independent question still receives them on a hit.
  const readers = activeForms.map((form) => prepareFormSamples<ISample>(form, (value) => {
    const { success, solids, errors, warnings } = sampleRigForm(form, value, buildForms);
    const report: Report | undefined = onFindings && (errors.length || warnings.length)
      ? { form, value, errors, warnings }
      : undefined;
    let result: Built = solids;
    if (!success) {
      // Keep readable siblings, but never certify clearance using an incomplete set.
      const sentinel: IAutoMoviePhysicalShape = {
        kind: "hull",
        id: form.solidId,
        material: form.material,
        transform: form.transform,
        points: [],
      };
      result = [...solids, sentinel];
    }
    if (activeForms.length === 1 && staticSolids.length)
      result = [...staticSolids, ...result];
    return { value, solids: result, ...(report && { report }) };
  }, maxCached));

  if (readers.length === 1) {
    const channel: string = activeForms[0]!.channel;
    const reader = readers[0]!;
    return (readChannel) => {
      const sample: ISample = reader.read(readChannel(channel));
      if (sample.report) onFindings!(sample.report);
      return sample.solids;
    };
  }

  const channels: string[] = [];
  const byChannel = new Map<string, number>();
  const slots: number[] = activeForms.map(({ channel }) => {
    let slot = byChannel.get(channel);
    if (slot === undefined) {
      slot = channels.length;
      byChannel.set(channel, slot);
      channels.push(channel);
    }
    return slot;
  });
  const combinations = new Map<string, Built>();
  return (readChannel) => {
    const values: number[] = channels.map((id) => readChannel(id));
    const samples: ISample[] = readers.map((reader, i) => reader.read(values[slots[i]!]!));
    const key: string = samples.map(({ value }) => Object.is(value, -0) ? "-0" : String(value)).join(",");
    let result: Built | undefined = combinations.get(key);
    if (result !== undefined) combinations.delete(key);
    else {
      const joined: (Solid | IAutoMoviePhysicalShape)[] = [...staticSolids];
      for (const sample of samples)
        for (const solid of sample.solids) joined.push(solid);
      result = joined;
      if (combinations.size >= maxCached) combinations.delete(combinations.keys().next().value!);
    }
    combinations.set(key, result);
    if (onFindings)
      for (const sample of samples)
        if (sample.report) onFindings(sample.report);
    return result;
  };
}
