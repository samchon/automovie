import type { Endpoint } from "./Endpoint";
import type { IRectangle } from "./IRectangle";

/**
 * A rectangle at its entry.
 */
export function rectangle(endpoint: Endpoint): IRectangle {
  return { origin: endpoint.origin, rotation: endpoint.rotation };
}
