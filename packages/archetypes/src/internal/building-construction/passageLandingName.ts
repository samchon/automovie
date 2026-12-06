import type { PassageEndpoint } from "./PassageEndpoint";

/**
 * Read the declared endpoint's exact anchor path for diagnostics.
 */
export function passageLandingName(endpoint: PassageEndpoint): string {
  return typeof endpoint === "string" ? endpoint : endpoint.opening;
}
