import type { Vite } from "vitest/node";

/**
 * An esbuild plugin, typed as Vite publishes it in its dependency optimizer
 * options.
 *
 * This package bundles with the esbuild Vite itself transforms with, so both
 * read TypeScript alike, and takes its types the same way.
 */
export type EsbuildPlugin = NonNullable<
  NonNullable<Vite.DepOptimizationOptions["esbuildOptions"]>["plugins"]
>[number];
