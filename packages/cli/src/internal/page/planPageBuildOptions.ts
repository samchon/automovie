import type { AutoMovieCliProductionPageTypes } from "../../production/AutoMovieCliProductionPageTypes";

/**
 * The bundling options every AutoMovie page build applies over the
 * production's own Vite configuration: `automovie build` for the production's
 * page and the capture host's draw page. Vite merges an inline configuration
 * over the config file member by member (vite 5.4 `resolveConfig`,
 * `mergeConfig(loadResult.config, config)`), so these replace only `target` and
 * `commonjsOptions.strictRequires` and keep every other choice the production
 * makes.
 *
 * The published SDK packages are CommonJS with require cycles. Rollup's
 * CommonJS plugin hoists a required module's body unless it wraps the module,
 * and only forced wrapping (`strictRequires: true`) keeps the lazy
 * initialization the cycles need. ES2022 is the language level the SDK
 * packages compile to, so the bundle keeps their syntax instead of lowering it
 * to Vite's default browser target.
 */
export function planPageBuildOptions(): AutoMovieCliProductionPageTypes.BuildOptions {
  return {
    target: "es2022",
    commonjsOptions: { strictRequires: true },
  };
}
