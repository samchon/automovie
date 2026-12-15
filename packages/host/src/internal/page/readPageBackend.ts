import type { AutoMovieHostCaptureBackend } from "../../capture/AutoMovieHostCaptureBackend";

/**
 * Read the browser drawing backend shared by capture and render, which default
 * to the GPU.
 */
export function readPageBackend(
  value: string | undefined,
  host: "Capture" | "Render",
): AutoMovieHostCaptureBackend {
  const backend: string = value ?? "gpu";
  if (backend !== "gpu" && backend !== "software")
    throw new Error(`${host} --backend "${backend}" is not gpu or software`);
  return backend;
}
