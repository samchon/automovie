import type { AutoMovieCliCaptureBackend } from "../../capture/AutoMovieCliCaptureBackend";

/**
 * Read the browser drawing backend shared by capture and render, which default
 * to software drawing.
 */
export function readPageBackend(
  value: string | undefined,
  host: "Capture" | "Render",
): AutoMovieCliCaptureBackend {
  const backend: string = value ?? "software";
  if (backend !== "software" && backend !== "gpu")
    throw new Error(`${host} --backend "${backend}" is not software or gpu`);
  return backend;
}
