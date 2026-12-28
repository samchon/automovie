import type { IAutoMovieProductionCheck } from "@automovie/interface";
import { statSync } from "node:fs";
import * as path from "node:path";

import { AutoMovieHostProduction } from "../../../production/AutoMovieHostProduction";
import { runCaptureCommand } from "../../capture/runCaptureCommand";
import { awaitProductionLoad } from "../imports/awaitProductionLoad";
import { readProductionLayout } from "../layout/readProductionLayout";
import type { IReadCheckOptionsResult } from "./IReadCheckOptionsResult";
import { readCheckOptions } from "./readCheckOptions";

/**
 * Load the production's authored check definitions with its installed Node
 * runtime and print the selected observations. The module is editable trusted
 * production code, loaded without building unrelated sources. Status does not
 * execute checks. Only a requested and unsatisfied stage returns 1.
 *
 * @param props Raw command tokens, production root and capture environment.
 * @returns The requested stage's exit status, or zero for an ordinary read.
 */
export async function check(props: ICheckProps): Promise<number> {
  const options: IReadCheckOptionsResult = readCheckOptions(
    props.args,
    readProductionLayout(props.root).checks,
  );
  // A new production defines checks only when it has authored criteria.
  const {
    loadChecks: loadProductionCheckModule,
    runCheck: runProductionCheck,
  } = AutoMovieHostProduction;
  const module: AutoMovieHostProduction.IChecks =
    options.explicitModule ||
    statSync(path.resolve(props.root, options.module), {
      throwIfNoEntry: false,
    }) !== undefined
      ? await awaitProductionLoad(
          props.signal,
          (): Promise<AutoMovieHostProduction.IChecks> =>
            loadProductionCheckModule(props.root, options.module),
        )
      : {
          targets: [],
          sources: (): ReadonlyMap<string, string> => new Map(),
          kinds: [],
        };
  const report: IAutoMovieProductionCheck.IReport = await runProductionCheck({
    root: props.root,
    env: props.env,
    capture: (input): Promise<number> =>
      runCaptureCommand({
        ...input,
        write: (): void => {},
        signal: props.signal,
      }),
    targets: module.targets,
    kinds: module.kinds,
    options,
    measurementSources: module.sources,
    signal: props.signal,
  });
  const write: (text: string) => void =
    props.write ??
    ((text: string): void => {
      process.stdout.write(text);
    });
  if (options.json) write(`${JSON.stringify(report, null, 2)}\n`);
  else if (report.items.length === 0)
    write(`No production checks selected. Edit ${options.module}.\n`);
  else {
    const items: IAutoMovieProductionCheck.IResult[] = [...report.items];
    const lines: string[] = items
      .sort(
        (
          a: IAutoMovieProductionCheck.IResult,
          b: IAutoMovieProductionCheck.IResult,
        ): number =>
          Number(a.state === "passed") - Number(b.state === "passed"),
      )
      .map(
        (item: IAutoMovieProductionCheck.IResult): string =>
          `${item.state} ${item.target}/${item.id}: ${item.title} (${item.scope})\n` +
          `  ${item.message}${item.evidence === undefined ? "" : ` [${item.evidence}]`}`,
      );
    write(`${lines.join("\n")}\n`);
  }
  return report.blocked ? 1 : 0;
}

interface ICheckProps {
  /**
   * Tokens after the `check` command.
   */
  readonly args: readonly string[];

  /**
   * The production's working directory.
   */
  readonly root: string;

  /**
   * Environment passed to any expressly refreshed capture.
   */
  readonly env: Readonly<Record<string, string | undefined>>;

  /**
   * Output sink, default standard output.
   */
  readonly write?: (text: string) => void;

  /**
   * Ends the run before its report. An interrupted check keeps its former
   * receipt.
   */
  readonly signal?: AbortSignal;
}
