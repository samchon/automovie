import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { UserConfig } from "vite" with { "resolution-mode": "import" };

import type { AutoMovieCliProductionPageTypes } from "./AutoMovieCliProductionPageTypes";
import { planModulePageViteConfig } from "./internal/planModulePageViteConfig";
import { writeProductionModulePage } from "./internal/writeProductionModulePage";

/** Public operations for generated pages inside a production. */
export namespace AutoMovieCliProductionPage {
  /** Write the page files and return the production paths and cleanup method. */
  export function writeModulePage(
    props: AutoMovieCliProductionPageTypes.WriteProps,
  ): AutoMovieCliProductionPageTypes.WrittenPage {
    return writeProductionModulePage(props);
  }

  /** Plan the Vite config that serves or bundles a written module page. */
  export function planViteConfig(
    page: AutoMovieCliProductionPageTypes.PageConfig,
  ): AutoMovieCliProductionPageTypes.ViteConfig {
    return planModulePageViteConfig(page);
  }

  /**
   * Configure the production's inspector page and the CLI pages that load it.
   * Pass the config file's `import.meta.url` and `import.meta.resolve` so
   * dependency resolution and scratch paths belong to that production. The
   * resolver must resolve the installed SDK packages and the browser's
   * Three.js.
   */
  export function viteConfig(
    configUrl: string,
    resolveDependency: (id: string) => string,
  ): UserConfig {
    const productionRoot: string = fileURLToPath(new URL(".", configUrl));
    const linkedSdk: string[] = [
      "@automovie/engine",
      "@automovie/motions",
      "@automovie/render",
      "@automovie/viewer",
    ].filter((id: string): boolean => resolveDependency(id).endsWith(".ts"));

    return {
      resolve: {
        // Published CommonJS SDKs share the browser's ESM Three.js instance.
        alias: [
          {
            find: /^three$/,
            replacement: fileURLToPath(resolveDependency("three")),
          },
        ],
      },
      optimizeDeps: {
        include: linkedSdk,
        // Linked source can change without touching the production's lockfile.
        force: linkedSdk.length !== 0,
      },
      build: {
        target: "es2022",
        // Preserve lazy initialization across published SDK require cycles.
        commonjsOptions: { strictRequires: true },
      },
      server: {
        host: "127.0.0.1",
        port: 5173,
        strictPort: true,
        watch: {
          ignored: (file: string): boolean => {
            const local: string = relative(
              productionRoot,
              resolve(productionRoot, file),
            );
            if (
              isAbsolute(local) ||
              local === ".." ||
              local.startsWith(`..${sep}`)
            )
              return false;
            return local
              .split(sep)
              .some(
                (component: string): boolean =>
                  component === ".tmp" ||
                  component === ".cache" ||
                  component === "media",
              );
          },
        },
      },
    };
  }
}
