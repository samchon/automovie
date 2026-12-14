import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/** Return a product or sum, throwing its own message where it overflows. */
export function representable(
  result: number,
  message: string = "The declared basis extension value row overflows.",
): number {
  if (overflowsBinary64(result)) throw new Error(message);
  return result;
}
