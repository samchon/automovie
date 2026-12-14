import type { IAutoMovieWarnAnalysisTargetKeys } from "@automovie/interface";

export function warnAnalysisTargetKeys(
  props: IAutoMovieWarnAnalysisTargetKeys.IProps,
): void {
  const reported: Set<string> = new Set<string>(props.keys);
  for (const target of props.targets)
    if (!reported.has(target.key))
      props.warnings.push({
        code: "target-key-unknown",
        detail: `target for "${target.key}" names no metric this study reports; the target was ignored`,
        subject: target.key,
      });
}
