import * as fs from "node:fs";
import * as path from "node:path";

import type { AutoMovieCliProductionPageTypes } from "./AutoMovieCliProductionPageTypes";
import { planPageResolveOptions } from "../internal/page/planPageResolveOptions";

/*
 * The config file names Vite looks for in a root, in Vite's order
 * (`DEFAULT_CONFIG_FILES` in vite 5.4 `src/node/constants.ts`), so a
 * production that renames its config keeps it in every CLI page.
 */
const VITE_CONFIG_FILES: readonly string[] = [
  "vite.config.js",
  "vite.config.mjs",
  "vite.config.ts",
  "vite.config.cjs",
  "vite.config.mts",
  "vite.config.cts",
];

/** Public operations for generated pages inside a production. */
export namespace AutoMovieCliProductionPage {
  /** Write the page files and return the production paths and cleanup method. */
  export function writeModulePage(
    props: AutoMovieCliProductionPageTypes.WriteProps,
  ): AutoMovieCliProductionPageTypes.WrittenPage {
    const module: string = path.resolve(props.root, props.module);
    if (!fs.existsSync(module))
      throw new Error(`The subject module ${module} does not exist`);

    const folder: string = path.join(
      props.root,
      "node_modules",
      ".cache",
      "automovie",
      `${props.kind}-${process.pid}-${Date.now()}`,
    );
    fs.mkdirSync(folder, { recursive: true });
    const relative: string = path
      .relative(folder, module)
      .split(path.sep)
      .join("/");
    fs.writeFileSync(
      path.join(folder, "index.html"),
      `<!doctype html>\n<html><head><meta charset="utf-8" /><title>${props.title}</title></head><body>${props.body}<script type="module" src="./main.js"></script></body></html>\n`,
    );
    fs.writeFileSync(
      path.join(folder, "main.js"),
      props.script(relative.startsWith(".") ? relative : `./${relative}`),
    );

    const config: string | undefined = VITE_CONFIG_FILES.map(
      (name: string): string => path.join(props.root, name),
    ).find((file: string): boolean => fs.existsSync(file));
    const publicDir: string = path.join(props.root, "public");
    return {
      folder,
      configFile: config ?? false,
      publicDir: fs.existsSync(publicDir) ? publicDir : false,
      remove: (): void => fs.rmSync(folder, { recursive: true, force: true }),
    };
  }

  /**
   * Plan the Vite config that serves or bundles a written module page.
   *
   * Vite merges the page's Three deduplication with the production's resolver
   * options when the page root can resolve Three.
   */
  export function planViteConfig(
    page: AutoMovieCliProductionPageTypes.PageConfig,
  ): AutoMovieCliProductionPageTypes.ViteConfig {
    return {
      root: page.folder,
      configFile: page.configFile,
      publicDir: page.publicDir,
      logLevel: "warn",
      clearScreen: false,
      resolve: planPageResolveOptions(page.folder),
      optimizeDeps: { entries: ["index.html"] },
    };
  }
}
