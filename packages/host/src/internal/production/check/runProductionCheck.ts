import type { IAutoMovieProductionCheck } from "@automovie/interface";

import type { AutoMovieHostProduction } from "../../../production/AutoMovieHostProduction";
import { checkInterruption } from "../../command/checkInterruption";
import { createProductionSdkReader } from "../imports/createProductionSdkReader";
import { readProductionRevision } from "../readProductionRevision";
import type { ICreateProductionCheckInputScopeResult } from "./ICreateProductionCheckInputScopeResult";
import { createProductionCheckInputScope } from "./createProductionCheckInputScope";
import { createProductionCheckMediaHash } from "./createProductionCheckMediaHash";
import { evaluateProductionCheck } from "./evaluateProductionCheck";
import { indexProductionCheckKinds } from "./indexProductionCheckKinds";

/**
 * Verify selected production checks and write their receipt.
 *
 * @throws When the selection names no check, or the run is aborted.
 */
export async function runProductionCheck(
  props: AutoMovieHostProduction.IRunCheckInput,
): Promise<IAutoMovieProductionCheck.IReport> {
  const { options, root }: typeof props = props;
  const kinds: ReadonlyMap<string, AutoMovieHostProduction.ICheckKind> =
    indexProductionCheckKinds(props.kinds ?? []);
  const targets: Map<string, IProductionCheckTarget> = new Map();
  for (const target of props.targets) {
    if (target.id.trim() === "" || targets.has(target.id))
      throw new Error(
        `check needs a unique ID and a check list for each target: ${target.id}.`,
      );
    targets.set(target.id, target);
  }
  if (options.subjects.length === 0 && targets.size > 1)
    throw new Error(
      `Select --subject from: ${[...targets.keys()].join(", ")}.`,
    );
  const selected: readonly string[] =
    options.subjects.length === 0
      ? [...targets.keys()]
      : [...new Set(options.subjects)];
  if (options.require !== null && selected.length === 0)
    throw new Error(
      `Define a verification target before requiring ${options.require}.`,
    );
  const only: Set<string> = new Set(options.only);
  const found: Set<string> = new Set();
  const plans: IRunProductionCheckPlan[] = [];
  for (const id of selected) {
    const target: IProductionCheckTarget | undefined = targets.get(id);
    if (target === undefined)
      throw new Error(`No verification target named ${id}.`);
    const requirements: readonly string[] | undefined =
      options.require === null ||
      !Object.hasOwn(target.required ?? {}, options.require)
        ? undefined
        : target.required?.[options.require];
    if (
      options.require !== null &&
      (requirements === undefined ||
        requirements.length === 0 ||
        requirements.some((name: string): boolean => name.trim() === ""))
    )
      throw new Error(
        `Target ${id} needs named requirements for verification stage ${options.require}.`,
      );
    const seen: Set<string> = new Set();
    for (const check of target.checks) {
      if (
        check.id.trim() === "" ||
        check.title.trim() === "" ||
        check.scope.trim() === "" ||
        seen.has(check.id)
      )
        throw new Error(
          `Target ${id} needs unique check IDs, titles and scopes: ${check.id}.`,
        );
      seen.add(check.id);
      if (only.has(check.id)) found.add(check.id);
    }
    plans.push({ target, requirements });
  }
  for (const id of only)
    if (!found.has(id))
      throw new Error(`No selected verification check named ${id}.`);

  const items: IAutoMovieProductionCheck.IResult[] = [];
  let revision: string | undefined;
  const inputScope: ICreateProductionCheckInputScopeResult =
    createProductionCheckInputScope(root);
  const context: AutoMovieHostProduction.ICheckContext = {
    root,
    env: props.env,
    ...(props.capture === undefined ? {} : { capture: props.capture }),
    signal: props.signal,
    hashFile: createProductionCheckMediaHash(),
    hashInputs: (names, module) =>
      inputScope.hashInputs(
        names,
        module === undefined
          ? undefined
          : {
              source: module.source,
              ...(props.measurementSources === undefined
                ? {}
                : { sources: props.measurementSources }),
            },
      ),
    readSdkIdentity: createProductionSdkReader(root, "production"),
    isCheckoutRevision: async (recorded: unknown): Promise<boolean> =>
      typeof recorded === "string" &&
      /^(?:[a-f\d]{40}|[a-f\d]{64})$/u.test(recorded) &&
      (await inputScope.checkout()) === (await inputScope.project()) &&
      recorded === (revision ??= readProductionRevision(root)),
  };
  for (const { target, requirements } of plans) {
    const remaining: Set<string> = new Set(requirements);
    for (const check of target.checks) {
      const required: boolean = remaining.delete(check.id);
      const chosen: boolean = only.size === 0 || only.has(check.id);
      if (!chosen && !required) continue;
      const execute: boolean = options.run && chosen;
      let result: AutoMovieHostProduction.ICheckOutcome;
      try {
        result =
          check.enabled === false
            ? {
                state: "disabled",
                message: "Enable the check to obtain current evidence.",
              }
            : await evaluateProductionCheck({
                target: target.id,
                check,
                kinds,
                context,
                execute,
              });
      } catch (error) {
        props.signal?.throwIfAborted();
        result = {
          state: "unobserved",
          message: error instanceof Error ? error.message : String(error),
        };
      }
      items.push({
        target: target.id,
        id: check.id,
        title: check.title,
        scope: check.scope,
        required,
        ...result,
      });
      await checkInterruption(props.signal);
    }
    for (const missing of remaining)
      items.push({
        target: target.id,
        id: missing,
        title: missing,
        scope: options.require ?? "",
        required: true,
        state: "not-run",
        message:
          "Restore the required check or record the changed requirement at its owner.",
      });
  }
  return {
    targets: selected,
    requiredStage: options.require,
    items,
    blocked: items.some(
      (item: IAutoMovieProductionCheck.IResult): boolean =>
        item.required && item.state !== "passed",
    ),
  };
}

/** A subject with checks of any kind. */
type IProductionCheckTarget =
  IAutoMovieProductionCheck<AutoMovieHostProduction.ICheckDefinition>;

interface IRunProductionCheckPlan {
  readonly target: IProductionCheckTarget;
  readonly requirements: readonly string[] | undefined;
}
