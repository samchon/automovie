import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieResult,
} from "@automovie/interface";

/** Read a template's prepared output and publish the findings it supplied. */
export function readAuthoredHumanMotion(
  context: IAutoMovieMotionHumanActionContext,
  template: IAutoMovieMotionHumanTemplate,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  let failures: IAutoMovieMotionError[] | undefined;
  function notice(finding: IAutoMovieMotionError): void {
    if (finding.severity === "error") (failures ??= []).push(finding);
    context.notice?.(finding);
  }
  const authored = template({ ...context, notice });
  if ("success" in authored) {
    for (const warning of authored.warnings ?? [])
      notice(warning.severity === "warning" ? warning : { ...warning, severity: "warning" });
    if (!authored.success)
      for (const error of authored.errors)
        notice(error.severity === "error" ? error : { ...error, severity: "error" });
    return failures === undefined ? authored : { success: false, value: authored.value, errors: failures };
  }
  return failures === undefined
    ? { success: true, value: authored }
    : { success: false, value: authored, errors: failures };
}
