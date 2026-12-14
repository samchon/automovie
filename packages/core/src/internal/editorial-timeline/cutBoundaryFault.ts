import type { ICutBoundaryFault } from "./ICutBoundaryFault";

/** Record a sampling throw as a boundary fault with its message. */
export function cutBoundaryFault(error: unknown): ICutBoundaryFault {
  return {
    success: false,
    fault: error instanceof Error ? error.message : String(error),
  };
}
