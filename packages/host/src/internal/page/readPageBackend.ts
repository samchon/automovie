import type { AutoMovieHostCaptureBackend } from "../../capture/AutoMovieHostCaptureBackend";

import { PAGE_BACKEND_DEFAULT } from "./PAGE_BACKEND_DEFAULT";

/** Read the browser drawing backend shared by capture and render. */
export function readPageBackend(
  value: string | undefined,
  host: "Capture" | "Render",
): AutoMovieHostCaptureBackend {
  const backend: string = value ?? PAGE_BACKEND_DEFAULT;
  if (backend !== "gpu" && backend !== "software")
    throw new Error(`${host} --backend "${backend}" is not gpu or software`);
  return backend;
}
