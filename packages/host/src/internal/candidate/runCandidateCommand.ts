import { AutoMovieHostCandidate } from "../../candidate/AutoMovieHostCandidate";
import type { IAutoMovieHostCandidateRate } from "../../candidate/IAutoMovieHostCandidateRate";
import { readCandidateCommand } from "./readCandidateCommand";

export async function runCandidateCommand(props: {
  root: string;
  args: readonly string[];
  now?: string;
  signal?: AbortSignal;
}): Promise<string> {
  const operation: AutoMovieHostCandidate.IOperation = readCandidateCommand(
    props.args,
    props.now ?? new Date().toISOString(),
  );
  const result:
    | IAutoMovieHostCandidateRate[]
    | AutoMovieHostCandidate.IChangeReceipt = await AutoMovieHostCandidate.run({
      root: props.root,
      operation,
      signal: props.signal,
    });
  return JSON.stringify(
    result,
    null,
    operation.type === "rate" ? 2 : undefined,
  );
}
