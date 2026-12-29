import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartPoseReader,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerParts,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieError,
  IAutoMovieModelReader,
  IAutoMoviePartModel,
  IAutoMoviePartPerformance,
  IAutoMoviePartPoseRequest,
  IAutoMoviePartReader,
  IAutoMoviePartScene,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../../session";
import { finding } from "../../diagnostics/finding";
import type { IBinding } from "../../records/IBinding";
import { createUsePlan } from "../../records/createUsePlan";
import type { IForest } from "../../records/inputs/IForest";
import { collectionKey } from "../../records/inputs/collectionKey";
import type { IServiceHost } from "../IServiceHost";
import type { IPartModelQueries } from "./IPartModelQueries";
import { passPartOpening } from "./passPartOpening";
import { stagePartPerformance } from "./stagePartPerformance";
import { stagePartScene } from "./stagePartScene";
import { toRelativePartFinding } from "./toRelativePartFinding";

/**
 * Register the lazy `compiler.parts` family for one session and bind it to each view.
 *
 * `replace` and `update` mutate only the `"part-model"` subset via disjoint `database.submit`
 * edits while leaving unrelated declaration families intact. `prepare` returns a revision-pinned
 * reader whose immutable compiled snapshot survives subsequent edits, eviction and session close
 * until `reader.close()` releases it.
 */
export function installParts(
  registry: IAutoMovieCompilerRegistry,
  host: IServiceHost,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerParts {
  const queries: IPartModelQueries = host.openPartModelQueries(registry);
  const { database } = host;

  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerParts => {
    const binding: IBinding = request.run as IBinding;

    function openMutable(): {
      readonly forest: IForest;
      readonly entry: string;
    } | {
      readonly failure: IAutoMovieResult<never, IAutoMovieError, null>;
    } {
      if (binding.isClosed()) {
        return {
          failure: {
            success: false,
            value: null,
            errors: [
              finding(
                "stale",
                [],
                [],
                binding.entry,
                "An open compiler entry view",
                "This entry view was closed.",
                "Open a fresh entry view from a live compiler session.",
              ),
            ],
          },
        };
      }
      if (binding.pinned) {
        return {
          failure: {
            success: false,
            value: null,
            errors: [
              finding(
                "stale",
                [],
                [],
                binding.entry,
                "A mutable compiler session view",
                "A pinned snapshot is read-only and cannot accept part-model edits.",
                "Submit part-model edits on the compiler session or entry view instead of a pin.",
              ),
            ],
          },
        };
      }
      const forest: IForest | undefined = database.snapshot(binding.entry);
      if (forest === undefined) {
        return {
          failure: {
            success: false,
            value: null,
            errors: [
              finding(
                "stale",
                [],
                [],
                binding.entry,
                "A live compiler session",
                "The session closed or its compiler bundle changed.",
                "Open a fresh compiler session and resubmit the entry.",
              ),
            ],
          },
        };
      }
      return { forest, entry: binding.entry };
    }

    function submitEdit(
      entry: string,
      change: IAutoMovieCompilerEdit,
      preErrors: readonly IAutoMovieError[],
    ): IAutoMovieResult<number, IAutoMovieError, number | null> {
      let submitted: ReturnType<typeof database.submit>;
      try {
        submitted = database.submit(entry, change);
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === "Compiler operation during an active transaction"
        ) {
          return {
            success: false,
            value: null,
            errors: [
              finding(
                "stale",
                [],
                [],
                entry,
                "An idle compiler session",
                "Reentrant mutation during an active compiler transaction is refused.",
                "Complete the active compiler read before editing part-model declarations.",
              ),
            ],
          };
        }
        throw error;
      }
      const after: IForest | undefined = database.snapshot(entry);
      const revision: number | null = after?.revision ?? null;
      const errors: readonly IAutoMovieError[] = [
        ...preErrors,
        ...(submitted.success ? [] : submitted.errors),
      ];
      if (errors.length === 0 && revision !== null)
        return { success: true, value: revision };
      return {
        success: false,
        value: revision,
        errors:
          errors.length > 0
            ? errors
            : [
                finding(
                  "stale",
                  [],
                  [],
                  entry,
                  "A live compiler session",
                  "The session closed before the revision could be read.",
                  "Open a fresh compiler session.",
                ),
              ],
      };
    }

    return {
      replace(
        models: readonly IAutoMoviePartModel[],
      ): IAutoMovieResult<number, IAutoMovieError, number | null> {
        const opened = openMutable();
        if ("failure" in opened) return opened.failure;
        const { forest, entry } = opened;
        const existingCollection = forest.collections.get(
          collectionKey("part-model"),
        );
        const existingIds: ReadonlySet<string> = new Set(
          existingCollection ? existingCollection.members.keys() : [],
        );

        const add: IAutoMoviePartModel[] = [];
        const update: IAutoMoviePartModel[] = [];
        const submittedIds: Set<string> = new Set();
        const preErrors: IAutoMovieError[] = [];

        for (let i: number = 0; i < models.length; ++i) {
          const item: IAutoMoviePartModel = models[i]!;
          const sources: readonly IAutoMovieCompilerLocation[] =
            item.location !== undefined ? [item.location] : [];
          if (item.id === "") {
            preErrors.push(
              finding(
                "range",
                [i, "id"],
                sources,
                item.id,
                "A non-empty part-model identifier",
                "Part-model identifier cannot be empty.",
                "Provide a non-empty literal id for each part-model.",
              ),
            );
            continue;
          }
          submittedIds.add(item.id);
          if (existingIds.has(item.id)) update.push(item);
          else add.push(item);
        }

        const remove: { readonly type: "part-model"; readonly id: string }[] = [];
        for (const id of existingIds) {
          if (!submittedIds.has(id)) remove.push({ type: "part-model", id });
        }

        const edit: IAutoMovieCompilerEdit = {
          ...(add.length > 0 ? { add } : {}),
          ...(update.length > 0 ? { update } : {}),
          ...(remove.length > 0 ? { remove } : {}),
        };
        return submitEdit(entry, edit, preErrors);
      },

      update(
        model: IAutoMoviePartModel,
      ): IAutoMovieResult<number, IAutoMovieError, number | null> {
        const opened = openMutable();
        if ("failure" in opened) return opened.failure;
        const { forest, entry } = opened;
        if (model.id === "") {
          const sources: readonly IAutoMovieCompilerLocation[] =
            model.location !== undefined ? [model.location] : [];
          return {
            success: false,
            value: forest.revision,
            errors: [
              finding(
                "range",
                ["id"],
                sources,
                model.id,
                "A non-empty part-model identifier",
                "Part-model identifier cannot be empty.",
                "Provide a non-empty id matching an existing part-model.",
              ),
            ],
          };
        }
        return submitEdit(entry, { update: [model] }, []);
      },

      prepare(
        id: string,
        poseRequest: IAutoMoviePartPoseRequest,
      ): IAutoMovieResult<
        IAutoMoviePartReader,
        IAutoMovieError,
        IAutoMoviePartReader | null
      > {
        const binding = request.run as IBinding;
        const plan = "withPlan" in binding
          ? createUsePlan({
              entries: [
                { query: "partModel.compile", input: { id }, hasInput: true, uses: 1 },
              ],
            })
          : undefined;
        const run: IAutoMovieCompilerRequest["run"] =
          plan !== undefined ? binding.withPlan(plan) : request.run;
        return run<
          IAutoMoviePartReader,
          IAutoMovieModelReader.Finding,
          IAutoMoviePartReader | null
        >(
          { selection: { target: "part-model", id } },
          (context) => {
            const revision: number = database.seen(context).forest.revision;
            const compiled = queries.compile(context, { id }, "omit");
            const errors = compiled.success ? [] : [...compiled.errors];
            const warnings = compiled.warnings ? [...compiled.warnings] : [];
            if (compiled.value === null) {
              return {
                success: false,
                value: null,
                errors: errors.length > 0
                  ? errors
                  : [
                      {
                        domain: "compiler",
                        producer: "partModel.prepare",
                        kind: "missing",
                        severity: "error",
                        path: "",
                        segments: [],
                        sources: [],
                        iterations: [],
                        value: id,
                        expected: "A compiled part-model",
                        reason: `Part-model "${id}" produced no compiled structure.`,
                        fix: "Repair the part-model declaration before preparing a reader.",
                      },
                    ],
                ...(warnings.length > 0 ? { warnings } : {}),
              };
            }
            const prepared = AutoMovieGeometryModel.preparePart(
              compiled.value,
              poseRequest,
            );
            if (prepared.warnings)
              warnings.push(...prepared.warnings.map(toRelativePartFinding));
            if (!prepared.success)
              errors.push(...prepared.errors.map(toRelativePartFinding));
            if (prepared.value === null) {
              return {
                success: false,
                value: null,
                errors,
                ...(warnings.length > 0 ? { warnings } : {}),
              };
            }
            let active: IAutoMovieGeometryPartPoseReader | null = prepared.value;
            const handle: IAutoMoviePartReader = {
              revision,
              pose(values, from) {
                if (active === null) {
                  return {
                    success: false,
                    value: null,
                    errors: [
                      finding(
                        "stale",
                        [],
                        [],
                        id,
                        "An open part-model pose reader",
                        "This part-model reader was closed.",
                        "Prepare a fresh reader from an open compiler session.",
                      ),
                    ],
                  };
                }
                return active.pose(values, from);
              },
              webs(values) {
                if (active === null) {
                  return {
                    success: false,
                    value: null,
                    errors: [
                      finding(
                        "stale",
                        [],
                        [],
                        id,
                        "An open part-model pose reader",
                        "This part-model reader was closed.",
                        "Prepare a fresh reader from an open compiler session.",
                      ),
                    ],
                  };
                }
                return active.webs(values);
              },
              close(): void {
                active = null;
              },
            };
            const beside = warnings.length > 0 ? { warnings } : {};
            return errors.length === 0
              ? { success: true, value: handle, ...beside }
              : { success: false, value: handle, errors, ...beside };
          },
        );
      },

      appearance(id: string) {
        return request.run(
          { selection: { target: "part-model", id } },
          (context) => queries.appearance(context, { id }),
        );
      },

      stage(input: IAutoMoviePartPerformance) {
        return stagePartPerformance(request, database, queries, input);
      },

      scene(input: IAutoMoviePartScene) {
        return stagePartScene(
          request,
          database,
          queries,
          input,
          host.withPartSceneRidingSupports,
        );
      },

      passage(space, path, state) {
        return passPartOpening(request, queries, space, path, state);
      },
    };
  };
}
