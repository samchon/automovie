import type { AutoMovieHostProductionPage } from "../../production/AutoMovieHostProductionPage";

/**
 * The bundling options `automovie build` applies over the production's own
 * Vite configuration when it bundles the production's page. Vite merges an
 * inline configuration over the config file member by member (vite 7.3.8
 * `resolveConfig`, `mergeConfig(loadResult.config, config)`), so these replace
 * only `target` and `commonjsOptions.strictRequires` and keep every other
 * choice the production makes.
 *
 * The SDK packages are CommonJS, and modules of geometry, archetypes, compiler
 * and kinematics require one another in cycles. Rollup's CommonJS plugin hoists
 * a required module's body unless it wraps the module, and only forced wrapping
 * (`strictRequires: true`) keeps the lazy initialization a cycle needs. ES2022
 * is the language level the SDK packages compile to, so the bundle keeps their
 * syntax instead of lowering it to Vite's default browser target.
 */
export function planPageBuildOptions(): AutoMovieHostProductionPage.IBuildOptions {
  return {
    target: "es2022",
    commonjsOptions: { strictRequires: true },
  };
}
