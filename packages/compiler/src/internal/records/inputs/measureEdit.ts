import type { IAutoMovieCompilerJobRequest } from "../../../session";

/** Hold binary copies against the old generation until the edit is admitted or refused. */
export function measureEdit(trial: IAutoMovieCompilerJobRequest.ITrial): {
  readonly debit: IAutoMovieCompilerJobRequest.ITrial["debit"];
  readonly copy: (size: number) => void;
  readonly release: () => void;
} {
  const copies: (() => void)[] = [];
  return {
    debit: trial.debit,
    copy(size) {
      trial.debit("operations", size);
      trial.debit("traversed", size);
      trial.checkpoint?.("measuring an edit", size);
      copies.push(trial.reserve(size));
    },
    release() {
      for (const release of copies) release();
      copies.length = 0;
    },
  };
}
