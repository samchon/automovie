import type { AuthoredLayer } from "./AuthoredLayer";

/**
 * Every authored layer, canon first and then in pipeline order.
 */
export const AUTHORED_LAYERS: readonly AuthoredLayer[] = [
  "settings",
  "brief",
  "treatments",
  "scripts",
  "screenplay",
];
