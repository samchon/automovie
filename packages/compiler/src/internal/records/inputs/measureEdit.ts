import type { IAutoMovieCompilerJobRequest } from "../../../session";
import { releaseAll } from "../releaseAll";

/** Hold binary copies against the old generation until the edit is admitted or refused. */
export function measureEdit(trial: IAutoMovieCompilerJobRequest.ITrial): {
  readonly debit: IAutoMovieCompilerJobRequest.ITrial["debit"];
  readonly reserve: (size: number) => void;
  readonly copy: (size: number) => void;
  readonly release: () => void;
} {
  const copies: (() => void)[] = [];
  return {
    debit(resource, count) {
      const admitted = trial.debit(resource, count);
      if (!admitted) trial.checkpoint?.("accepting an edit");
      return admitted;
    },
    reserve(size) {
      trial.checkpoint?.("accepting an edit", size);
      copies.push(trial.reserve(size));
    },
    copy(size) {
      trial.debit("operations", size);
      trial.debit("traversed", size);
      trial.checkpoint?.("measuring an edit", size);
      copies.push(trial.reserve(size));
    },
    release() {
      releaseAll(copies);
    },
  };
}
