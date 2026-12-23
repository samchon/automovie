import type { IHostMode } from "../command/IHostMode";

/** The ways to call `automovie review`: record the inspector or mark a film. */
export const REVIEW_MODES = {
  inspector: { name: "--url", request: [] },
  film: { name: "--file or --mark", request: [] },
} as const satisfies Readonly<Record<string, IHostMode>>;
