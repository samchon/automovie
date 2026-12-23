import type { IHostMode } from "../command/IHostMode";

/**
 * The ways to call `automovie capture`, each selected by the option it is
 * named after. A lookup draws nothing and takes only the record's subject. A
 * review plan is arithmetic and takes no request.
 */
export const CAPTURE_MODES = {
  module: { name: "--module", request: null },
  file: { name: "--file", request: null },
  retained: { name: "--retained", request: ["subject"] },
  "review-rate": { name: "--review-rate", request: [] },
} as const satisfies Readonly<Record<string, IHostMode>>;
