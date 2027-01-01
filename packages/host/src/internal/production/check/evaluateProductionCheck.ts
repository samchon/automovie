import { AutoMovieCompilerCheckJudging } from "@automovie/compiler";
import * as path from "node:path";

import type { AutoMovieHostProduction } from "../../../production/AutoMovieHostProduction";
import { checkInterruption } from "../../command/checkInterruption";
import { hashText } from "../../file/hashText";
import { readProductionLayout } from "../layout/readProductionLayout";
import { digestProductionCheck } from "./digestProductionCheck";
import { readProductionCheckRecord } from "./readProductionCheckRecord";
import { writeProductionCheckReceipt } from "./writeProductionCheckReceipt";

/**
 * Run one check, or read what its last run left, as its kind describes.
 *
 * The identity of a run is the check without its `enabled` field, the kind's
 * receipt format and the kind's inputs. A run whose identity changes before it
 * ends keeps nothing.
 *
 * @throws When no kind has the check's name, an input cannot be read, or the
 *   run is aborted.
 */
export async function evaluateProductionCheck(
  props: IEvaluateProductionCheckProps,
): Promise<AutoMovieHostProduction.ICheckOutcome> {
  const { check, context, kinds }: IEvaluateProductionCheckProps = props;
  const kind: AutoMovieHostProduction.ICheckKind | undefined = kinds.get(
    check.kind,
  );
  if (kind === undefined)
    throw new Error(
      `No check kind named ${check.kind}. Known kinds: ${[...kinds.keys()].join(", ")}.`,
    );
  const runner: AutoMovieHostProduction.ICheckRunner | undefined = kind.run;
  if (runner === undefined) {
    if (kind.read === undefined)
      throw new Error(`The check kind ${kind.kind} needs read or run.`);
    return kind.read(check, context, null);
  }

  const refusal = runner.criterion?.(check);
  if (refusal) return refusal;
  const file: string = path.join(
    readProductionLayout(context.root).receipts,
    `${hashText(JSON.stringify([props.target, check.id]))}.json`,
  );
  const evidence: string = path.relative(context.root, file);
  const { format, text }: AutoMovieHostProduction.ICheckRunner = runner;
  const sign = async (): Promise<string> =>
    digestProductionCheck(check, format, await runner.inputs(check, context));

  if (props.execute && (runner.admits?.(check) ?? true)) {
    const signature: string = await sign();
    let run: AutoMovieHostProduction.ICheckRun;
    try {
      run = await runner.execute(check, context);
    } catch (error) {
      run = {
        outcome: {
          state: "failed",
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
    // What an abort broke off says nothing about the check.
    await checkInterruption(context.signal);
    if (run.retained === false) return run.outcome;
    const current = await sign();
    await checkInterruption(context.signal);
    if (current !== signature)
      return {
        state: "stale",
        message: text.changed,
        ...(run.outcome.evidence === undefined
          ? {}
          : { evidence: run.outcome.evidence }),
      };
    const receipt: IReceipt = {
      signature,
      format,
      outcome: run.outcome,
      ...(run.observation === undefined
        ? {}
        : { observation: run.observation }),
    };
    await writeProductionCheckReceipt(
      file,
      `${JSON.stringify(receipt)}\n`,
      run.outcome.state === "failed",
      context.signal,
    );
    return { evidence, ...run.outcome };
  }

  const saved: Awaited<ReturnType<typeof readProductionCheckRecord>> =
    await readProductionCheckRecord(file);
  if (
    saved === "damaged" ||
    (saved !== "missing" &&
      (typeof saved.value !== "object" || saved.value === null))
  )
    return {
      state: "unobserved",
      message:
        "The JSON record is damaged. Run check --run for this check to rebuild its receipt.",
      evidence,
    };
  const receipt: IReceipt | null =
    saved === "missing" ? null : (saved.value as IReceipt);
  if (kind.read !== undefined)
    return kind.read(
      check,
      context,
      receipt === null
        ? null
        : {
            outcome: receipt.outcome,
            observation: receipt.observation,
            isCurrent: async (): Promise<boolean> =>
              receipt.format === format && receipt.signature === (await sign()),
          },
    );
  const pending: AutoMovieHostProduction.ICheckOutcome | null =
    AutoMovieCompilerCheckJudging.receipt({
      receipt,
      current: { format, signature: await sign() },
      text,
    });
  if (pending !== null) return pending;
  // Only a kept receipt can answer its check.
  const { outcome, observation }: IReceipt = receipt!;
  return {
    evidence,
    ...(observation === undefined || runner.judge === undefined
      ? outcome
      : runner.judge(check, observation)),
  };
}

/** A retained run and the identity it was made under. */
interface IReceipt {
  readonly signature: string;
  readonly format: number;
  readonly outcome: AutoMovieHostProduction.ICheckOutcome;
  readonly observation?: unknown;
}

interface IEvaluateProductionCheckProps {
  /** The ID of the target that lists the check. */
  readonly target: string;
  readonly check: AutoMovieHostProduction.ICheckDefinition;
  readonly kinds: ReadonlyMap<string, AutoMovieHostProduction.ICheckKind>;
  readonly context: AutoMovieHostProduction.ICheckContext;

  /** Whether to run the check where its kind can. */
  readonly execute: boolean;
}
