import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/*
 * Refuse a point sum of this code's own that overflowed binary64.
 */
export function overflowed(value: number): void {
  if (overflowsBinary64(value))
    throw new Error("Catmull-Clark subdivision arithmetic must remain finite");
}
