import type { TestError } from "vitest";

import type { IUnitRow } from "./IUnitRow";

/**
 * An assertion can fail after the limit while the event loop is busy.
 * Count only timeout errors as an interruption. Use time alone when Vitest
 * supplies no errors. The pool reports file limits separately.
 */
export function readUnitOutcome(
  state: IUnitRow["state"],
  errors: readonly TestError[] | undefined,
  ms: number | undefined,
  testLimit?: number,
): Pick<IUnitRow, "state" | "ms" | "reason"> {
  const timedOut: boolean =
    state === "failed" &&
    testLimit !== undefined &&
    (errors?.length
      ? errors.every(({ name }: TestError): boolean =>
          name === "TestTimeoutError" || name === "HookTimeoutError",
        )
      : testLimit > 0 && (ms ?? 0) >= testLimit);
  return {
    state: timedOut ? "not finished" : state,
    ...(ms === undefined ? {} : { ms }),
    ...(errors?.length
      ? { reason: errors.map(({ stack, message }: TestError): string => stack ?? message).join("\n") }
      : {}),
  };
}
