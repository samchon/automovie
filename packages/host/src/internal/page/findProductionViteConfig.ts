import type { IViteConfigLoader } from "./IViteConfigLoader";

/**
 * Find the configuration file the production's own Vite loads, or `false` when
 * it finds none.
 *
 * The page is served from a folder below the production, where Vite's own search
 * would find no configuration. Vite does not publish the names it searches, so
 * its `loadConfigFromFile` runs over the production root. A configuration that
 * fails to load rejects with Vite's error.
 */
export async function findProductionViteConfig(
  vite: IViteConfigLoader,
  root: string,
): Promise<string | false> {
  const loaded: IViteConfigLoader.ILoaded | null =
    await vite.loadConfigFromFile(
      { command: "serve", mode: "development" },
      undefined,
      root,
    );
  return loaded === null ? false : loaded.path;
}
