import type { IHostMode } from "../command/IHostMode";

/** The operations of `automovie candidate` that read options. */
export const CANDIDATE_MODES = {
  open: { name: "open", request: [] },
  present: { name: "present", request: [] },
  request: { name: "request", request: [] },
  complete: { name: "complete", request: [] },
} as const satisfies Readonly<Record<string, IHostMode>>;
