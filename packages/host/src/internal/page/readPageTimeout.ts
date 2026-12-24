import { PAGE_TIMEOUT_DEFAULT } from "./PAGE_TIMEOUT_DEFAULT";

/**
 * Read the longest silence of a page in one call, in milliseconds: a number as
 * given, or command text decoded as a whole number from 1 to Node's setTimeout
 * limit, over which a delay becomes 1 ms instead of the requested wait
 * (https://nodejs.org/download/release/v22.23.0/docs/api/timers.html). A call is
 * the readiness of the draw function, the description or creation of a subject,
 * or one drawing. It is no deadline of a whole build or render.
 *
 * @param value The budget as a number or command text, or absent.
 * @param host The command a refusal names.
 * @returns The budget, milliseconds.
 * @throws For command text outside 1 through the setTimeout limit.
 */
export function readPageTimeout(
  value: string | number | undefined,
  host: "Capture" | "Render" | "Review",
): number {
  if (value === undefined) return PAGE_TIMEOUT_DEFAULT;
  if (typeof value === "number") return value;
  if (!/^[1-9]\d*$/u.test(value) || Number(value) > TIMER_LIMIT)
    throw new Error(
      `${host} --timeout-ms "${value}" is not a whole number of milliseconds from 1 to ${TIMER_LIMIT}`,
    );
  return Number(value);
}

/** The longest delay Node's setTimeout waits for, in milliseconds. */
const TIMER_LIMIT: number = 2_147_483_647;
