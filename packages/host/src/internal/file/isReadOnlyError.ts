import { readErrorCode } from "./readErrorCode";

/** Whether an operation failed because the place may not be written. */
export function isReadOnlyError(error: unknown): boolean {
  return ["EROFS", "EACCES", "EPERM"].includes(readErrorCode(error) ?? "");
}
