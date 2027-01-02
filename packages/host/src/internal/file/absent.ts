import { readErrorCode } from "./readErrorCode";

/** Answer a missing file with a value, and throw every other error. */
export function absent<T>(value: T): (error: unknown) => T {
  return (error: unknown): T => {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return value;
  };
}
