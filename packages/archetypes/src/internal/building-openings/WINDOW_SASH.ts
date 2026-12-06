import type { IWindowSash } from "./IWindowSash";

/**
 * Authored sash construction, metres; these are geometry conventions, not
 * measured window specifications.
 */
export const WINDOW_SASH: Readonly<IWindowSash> = {
  rail: 0.08,
  depth: 0.03,
  pane: 0.003175,
};
