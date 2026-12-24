import type { IPageArchiveFailure } from "./IPageArchiveFailure";

/** The line that tells a command's reader which preparation failed, where and why. */
export function describePageArchiveFailure(
  producer: string,
  failure: IPageArchiveFailure,
): string {
  return `The ${producer} archive of ${failure.subject} was not prepared. Its ${failure.stage} failed: ${failure.error}\n`;
}
