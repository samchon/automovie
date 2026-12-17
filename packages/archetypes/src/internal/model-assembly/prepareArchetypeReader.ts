import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ArchetypePartMassReader } from "./ArchetypePartMassReader";

/**
 * Publish only successful edits and retain no history of earlier snapshots.
 * Each snapshot owns its mutable slots. A shallow copy may share only immutable
 * facts, while any extension replaces its own slots.
 *
 * @param capture Read each declared scalar once, after assigning an edit order.
 * @param prepare Admit all parameters and retain only proven matching facts.
 * @param evaluate Compute one output, staging new facts on the private copy.
 * @returns A reader whose older views cannot overwrite a later accepted edit.
 */
export function prepareArchetypeReader<Params, Fields, Snapshot extends object, Id extends string, D extends string>(
  capture: (params: Params) => Fields,
  prepare: (
    fields: Fields,
    seed: number | undefined,
    prior: Snapshot | undefined,
  ) => AutoMovieArchetype.IAdmission<Snapshot>,
  evaluate: <K extends keyof AutoMovieArchetype.IOutputs<Id, D>>(
    candidate: Snapshot,
    fields: Fields,
    request: AutoMovieArchetype.IRequest<Id, K>,
    partMass: ArchetypePartMassReader,
  ) => AutoMovieArchetype.IAdmission<AutoMovieArchetype.IOutputs<Id, D>[K]>,
): AutoMovieArchetype.IReader<Params, Id, D> {
  let revision: number = 0;
  let accepted: number = 0;
  let prior: Snapshot | undefined;
  /** Scalar admission findings need only their feasible ranges and choices copied. */
  function refused(
    failure: Extract<AutoMovieArchetype.IAdmission<Snapshot>, { success: false }>,
  ): typeof failure {
    return {
      ...failure,
      errors: failure.errors.map((error) => ({
        ...error,
        feasible: error.feasible === null
          ? null
          : error.feasible.kind === "alternatives"
            ? { ...error.feasible, values: [...error.feasible.values] }
            : { ...error.feasible },
      })),
    };
  }
  return {
    edit(params: Params, seed?: number): AutoMovieArchetype.IView<Id, D> {
      const ordinal: number = ++revision;
      const fields: Fields = capture(params);
      let selected: Snapshot | undefined;
      // This view owns its admitted scalars. No mutable map crosses a
      // snapshot fork or survives a change of generation in the reader.
      let parts: Map<string, number> | undefined;
      // Admission depends only on the captured edit. An output-specific
      // refusal must still leave unrelated requests available.
      let refusal: Extract<AutoMovieArchetype.IAdmission<Snapshot>, { success: false }> | undefined;
      return {
        read<K extends keyof AutoMovieArchetype.IOutputs<Id, D>>(
          request: AutoMovieArchetype.IRequest<Id, K>,
        ): AutoMovieArchetype.IAdmission<AutoMovieArchetype.IOutputs<Id, D>[K]> {
          if (refusal !== undefined) return refused(refusal);
          if (selected === undefined) {
            const admitted: AutoMovieArchetype.IAdmission<Snapshot> = prepare(fields, seed, prior);
            if (!admitted.success) {
              // Untyped callers can supply executable or mutable evidence.
              // It has no immutable scalar identity and cannot be retained.
              if (admitted.warnings !== undefined || admitted.errors.some((
                { source, location, value },
              ) =>
                source !== undefined || location !== undefined || (value !== null &&
                  (typeof value === "object" || typeof value === "function" || typeof value === "symbol"))))
                return admitted;
              refusal = admitted;
              return refused(refusal);
            }
            // Admission belongs to this view. Even a reentrant first request
            // can share it without observing any staged output.
            selected = admitted.value;
          }
          const base: Snapshot = selected;
          const candidate: Snapshot = { ...base };
          let staged: { part: string; value: number } | undefined;
          const partMass: ArchetypePartMassReader = (part, resolve) => {
            const value: number | undefined = parts?.get(part);
            if (value !== undefined) return { success: true, value };
            const result = resolve(part);
            if (
              result.success && result.warnings === undefined && typeof part === "string"
            )
              staged = { part, value: result.value };
            return result;
          };
          const output: AutoMovieArchetype.IAdmission<AutoMovieArchetype.IOutputs<Id, D>[K]> = evaluate(candidate, fields, request, partMass);
          // A request getter may have published a newer snapshot on this very
          // view. Never replace it with an extension of the obsolete base.
          if (output.success && selected === base) {
            selected = candidate;
            if (staged !== undefined) {
              parts ??= new Map();
              parts.set(staged.part, staged.value);
            }
            if (ordinal >= accepted) {
              accepted = ordinal;
              prior = candidate;
            }
          }
          return output;
        },
      };
    },
  };
}
