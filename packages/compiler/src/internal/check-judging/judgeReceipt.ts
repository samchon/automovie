import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

/** Tell why a kept result no longer answers its check, or `null` when it does. */
export function judgeReceipt(
  { receipt, current, text }: AutoMovieCompilerCheckJudging.IReceiptProps,
): AutoMovieCompilerCheckJudging.IVerdict | null {
  if (receipt === null)
    return {
      state: "not-run",
      message: `Run this ${text.operation} with check --run.`,
    };
  if (receipt.format !== current.format)
    return {
      state: "stale",
      message: `The ${text.operation} receipt format changed. Run the ${text.operation} again.`,
    };
  return receipt.signature === current.signature
    ? null
    : { state: "stale", message: text.stale };
}
