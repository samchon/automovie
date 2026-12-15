/**
 * Draw with the host graphics driver (`gpu`, the default) or with SwiftShader
 * on the CPU (`software`). Choose `software` on a machine without a GPU, since
 * Chromium no longer falls back to SwiftShader by itself, or for output that
 * must not vary by machine.
 */
export type AutoMovieHostCaptureBackend = "gpu" | "software";
