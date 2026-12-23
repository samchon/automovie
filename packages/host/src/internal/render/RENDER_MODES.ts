import type { IHostMode } from "../command/IHostMode";

/**
 * The ways to call `automovie render`. A film draws the subject's whole clock
 * through its own camera, so of the request it reads only the subject, the
 * control passes and what the pose pass draws. A draft draws one interval through one view, and also reads
 * the inspection keys that the production's Render lists.
 */
export const RENDER_MODES = {
  film: { name: "without --draft", request: ["subject", "passes", "pose"] },
  draft: { name: "--draft", request: ["subject", "from", "to", "views"] },
} as const satisfies Readonly<Record<string, IHostMode>>;
