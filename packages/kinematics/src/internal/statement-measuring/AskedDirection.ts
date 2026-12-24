import type { IAskedRange } from "./IAskedRange";

/**
 * What one direction asks: a range, the value that it had at another moment, or nothing
 * where it is `null`.
 */
export type AskedDirection =
  | ({ readonly type: "range" } & IAskedRange)
  | {
      readonly type: "kept";
      /** Number of the moment. */
      readonly moment: number;
    }
  | null;
