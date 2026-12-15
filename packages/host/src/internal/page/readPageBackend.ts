import type { AutoMovieCliCaptureBackend } from "../../capture/AutoMovieCliCaptureBackend";

/**
 * Read the browser drawing backend shared by capture and render, which default
 * to the GPU.
 */
export function readPageBackend(
  value: string | undefined,
  host: "Capture" | "Render",
): AutoMovieCliCaptureBackend {
  const backend: string = value ?? "gpu";
  if (backend !== "gpu" && backend !== "software")
    throw new Error(`${host} --backend "${backend}" is not gpu or software`);
  return backend;
}
