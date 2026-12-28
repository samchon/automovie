import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieRigForm,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { modelForms } from "../model-form/modelForms";
import { evaluateRigForm } from "./evaluateRigForm";

/** Maximum number of distinct sampled control tuples retained per link evaluator. */
const MAX_CACHED_VALUES: number = 64;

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
export function prepareRigFormEvaluator(
  restSolids: readonly IAutoMovieRigSolid[],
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
): (readChannel: (id: string) => number) => readonly IAutoMovieRigSolid[] {
  const selectedIds = options?.selectedIds;
  const buildForms = options?.buildForms ?? modelForms;
  const maxCached: number =
    options?.maxCached !== undefined && options.maxCached > 0
      ? options.maxCached
      : MAX_CACHED_VALUES;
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
  const staticSolids: readonly IAutoMovieRigSolid[] = restSolids.filter(
    (solid) =>
      !replaced.has(solid.id) &&
      (selectedIds === undefined || selectedIds.has(solid.id)),
  );
  if (activeForms.length === 0) {
    return () => staticSolids;
  }

  const evaluateOne = (
    form: IAutoMovieRigForm,
    clamped: number,
  ): readonly IAutoMovieRigSolid[] => {
    const evaluated = evaluateRigForm(form, clamped, buildForms);
    if (onFindings && (evaluated.errors.length > 0 || evaluated.warnings.length > 0)) {
      onFindings({
        form,
        value: clamped,
        errors: evaluated.errors,
        warnings: evaluated.warnings,
      });
    }
    if (!evaluated.success) {
      // Preserve partial solids alongside an invalid sentinel so a failed intermediate
      // build never disappears and falsely certifies clearance even with sibling solids.
      const sentinel: IAutoMovieRigSolid = {
        kind: "hull",
        id: form.solidId,
        material: form.material,
        transform: form.transform,
        points: [],
      };
      return evaluated.solids.length > 0
        ? [...evaluated.solids, sentinel]
        : [sentinel];
    }
    return evaluated.solids;
  };

  // Fast single-form path keyed directly by clamped numeric control value.
  if (activeForms.length === 1) {
    const form: IAutoMovieRigForm = activeForms[0]!;
    const firstAt: number = form.rows[0]!.at;
    const lastAt: number = form.rows[form.rows.length - 1]!.at;
    const cache: Map<number, readonly IAutoMovieRigSolid[]> = new Map();
    return (readChannel: (id: string) => number): readonly IAutoMovieRigSolid[] => {
      const raw: number = readChannel(form.channel);
      const clamped: number =
        raw <= firstAt ? firstAt : raw >= lastAt ? lastAt : raw;
      const existing = cache.get(clamped);
      if (existing !== undefined) {
        // Refresh LRU recency.
        cache.delete(clamped);
        cache.set(clamped, existing);
        return existing;
      }
      const evaluated = evaluateOne(form, clamped);
      const combined: readonly IAutoMovieRigSolid[] =
        staticSolids.length === 0 ? evaluated : [...staticSolids, ...evaluated];
      if (cache.size >= maxCached) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(clamped, combined);
      return combined;
    };
  }

  const cache: Map<string, readonly IAutoMovieRigSolid[]> = new Map();
  return (readChannel: (id: string) => number): readonly IAutoMovieRigSolid[] => {
    const values: number[] = new Array(activeForms.length);
    for (let i: number = 0; i < activeForms.length; ++i) {
      const form: IAutoMovieRigForm = activeForms[i]!;
      const firstAt: number = form.rows[0]!.at;
      const lastAt: number = form.rows[form.rows.length - 1]!.at;
      const raw: number = readChannel(form.channel);
      values[i] = raw <= firstAt ? firstAt : raw >= lastAt ? lastAt : raw;
    }
    const key: string = values.join(",");
    const existing = cache.get(key);
    if (existing !== undefined) {
      cache.delete(key);
      cache.set(key, existing);
      return existing;
    }
    const built: IAutoMovieRigSolid[] = staticSolids.length ? [...staticSolids] : [];
    for (let i: number = 0; i < activeForms.length; ++i) {
      const solids = evaluateOne(activeForms[i]!, values[i]!);
      for (const s of solids) built.push(s);
    }
    if (cache.size >= maxCached) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, built);
    return built;
  };
}
