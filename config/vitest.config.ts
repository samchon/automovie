import * as fs from "node:fs";
import * as path from "node:path";
import { defineConfig } from "vitest/config";
import type { Vite } from "vitest/node";

/** The manifest fields a prebundling decision reads. */
interface IManifest {
  bin?: unknown;
  files?: string[];
  imports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

/**
 * List the dependencies esbuild prebundles for one package's run.
 *
 * Vite transforms an inlined workspace package module by module in every
 * package's run, so a suite that imports `@automovie/core` transforms its
 * whole source tree again, and that transform dominates most runs. A reached
 * workspace package that ships only its code is bundled once per run instead.
 * A package with a bin or files beside its sources, such as the CLI or the
 * template's scaffold, locates them from its own folder and stays inlined.
 * This package's own entry carries the lint, Evidence and build configs with
 * their tooling, so it stays inlined too. The libraries a bundled package
 * depends on are bundled beside it, so a test that imports `three` receives
 * the instance the bundled packages use. Vite resolves each entry from the
 * tested package, so a dependency it does not declare is named through the
 * package that does, as `parent > child`.
 *
 * @param root The tested package's folder.
 * @returns The bundled workspace packages and the libraries they depend on.
 */
function prebundled(root: string): string[] {
  const entries: Map<string, string> = new Map([[fs.realpathSync(__dirname), ""]]);
  const manifest: IManifest = read(root);
  // Breadth first, so a package the tested one declares keeps its own name.
  const queue: [folder: string, chain: string, name: string][] = Object.keys({
    ...manifest.dependencies,
    ...manifest.devDependencies,
  }).map((name: string): [string, string, string] => [root, "", name]);
  for (let i: number = 0; i < queue.length; ++i) {
    const [folder, chain, name] = queue[i]!;
    const real: string = fs.realpathSync(path.join(folder, "node_modules", name));
    const external: boolean = real.split(path.sep).includes("node_modules");
    // Only the workspace packages it declares bring a library in.
    if (entries.has(real) || (external && chain === "")) continue;
    const entry: string =
      chain === "" || resolves(root, name) === real ? name : `${chain} > ${name}`;
    if (external) {
      entries.set(real, entry);
      continue;
    }
    const dependency: IManifest = read(real);
    const code: boolean =
      dependency.bin === undefined &&
      (dependency.files ?? []).every((file: string): boolean =>
        /^(!.*|lib|src|package\.json|LICENSE|README\.md)$/u.test(file),
      );
    entries.set(real, code ? entry : "");
    if (code)
      for (const next of Object.keys(dependency.dependencies ?? {}))
        queue.push([real, entry, next]);
  }
  const bundled: Set<string> = new Set(
    [...entries.values()].filter((entry: string): boolean => entry !== ""),
  );
  if (bundled.size !== 0)
    for (const target of importedLibraries(root, manifest)) {
      bundled.add(target);
      bundled.add(packageOf(target));
    }
  return [...bundled].sort();
}

/**
 * The library modules the tested package's own sources reach through its
 * `imports` map, such as `#three-addon/lights/RectAreaLightUniformsLib` for
 * `three/examples/jsm/lights/RectAreaLightUniformsLib.js`.
 *
 * The tested package's sources stay inlined, so Node would load such a module
 * outside the bundle, and the library module it imports would be a second
 * instance beside the bundled one: an addon would install into another
 * `three`. Bundling each reached module with its library keeps one instance.
 */
function importedLibraries(root: string, manifest: IManifest): string[] {
  const maps: [key: string, target: string][] = Object.entries(manifest.imports ?? {})
    .filter((row: [string, unknown]): row is [string, string] =>
      typeof row[1] === "string" && !row[1].startsWith("."),
    );
  if (maps.length === 0) return [];
  const targets: Set<string> = new Set();
  const literal: RegExp = /["'](#[^"'\s]+)["']/gu;
  for (const file of sources(path.join(root, "src")))
    for (const [, specifier] of fs.readFileSync(file, "utf8").matchAll(literal))
      for (const [key, target] of maps) {
        const star: number = key.indexOf("*");
        if (star === -1) {
          if (specifier === key) targets.add(target);
          continue;
        }
        const prefix: string = key.slice(0, star);
        const suffix: string = key.slice(star + 1);
        if (
          specifier!.length >= prefix.length + suffix.length &&
          specifier!.startsWith(prefix) &&
          specifier!.endsWith(suffix)
        )
          targets.add(
            target.replace(
              "*",
              specifier!.slice(prefix.length, specifier!.length - suffix.length),
            ),
          );
      }
  return [...targets];
}

/** The package a bare module specifier names. */
function packageOf(specifier: string): string {
  const parts: string[] = specifier.split("/");
  return parts.slice(0, specifier.startsWith("@") ? 2 : 1).join("/");
}

/** The TypeScript files under a folder, if it exists. */
function sources(folder: string): string[] {
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file: string): boolean => /\.tsx?$/u.test(file))
    .map((file: string): string => path.join(folder, file));
}

/** The real folder of a package a folder resolves, or null if it has none. */
function resolves(folder: string, name: string): string | null {
  const link: string = path.join(folder, "node_modules", name);
  return fs.existsSync(link) ? fs.realpathSync(link) : null;
}

/** Read the package manifest in a folder. */
function read(folder: string): IManifest {
  return JSON.parse(fs.readFileSync(path.join(folder, "package.json"), "utf8"));
}

const include: string[] = prebundled(process.cwd());
const ssr: Vite.DepOptimizationOptions & { enabled: boolean } = {
  enabled: include.length !== 0,
  // Vite keys the bundle by the lockfile, never by linked sources, so a
  // cached bundle would run stale workspace code: bundle it on every run.
  force: true,
  include,
  esbuildOptions: { jsx: "automatic" },
};

// A forced run removes the bundle in its cache folder before writing its
// own, so concurrent runs of one package sharing that folder would delete
// the modules each other's workers import. Each resolved config gets a new
// folder under Vite's cache root, and the Vitest instance whose project
// uses that folder removes it once its own workers have stopped.
const created: Set<string> = new Set();

export default defineConfig({
  plugins: [
    {
      name: "automovie:run-cache",
      config(): Vite.UserConfig {
        const root: string = path.join(process.cwd(), "node_modules", ".vite");
        fs.mkdirSync(root, { recursive: true });
        const cacheDir: string = fs.mkdtempSync(path.join(root, "run-"));
        created.add(cacheDir);
        return { cacheDir };
      },
      configureVitest({ vitest, project }): void {
        const used: string = path.resolve(project.vite.config.cacheDir);
        for (const folder of created) {
          const relative: string = path.relative(folder, used);
          if (relative.startsWith("..") || path.isAbsolute(relative)) continue;
          created.delete(folder);
          vitest.onClose(
            (): Promise<void> =>
              fs.promises.rm(folder, { recursive: true, force: true, maxRetries: 3 }),
          );
        }
      },
    },
  ],
  esbuild: {
    jsx: "automatic",
  },
  test: {
    environment: "node",
    pool: "threads",
    isolate: false,
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/lib/**"],
    deps: {
      optimizer: { ssr },
    },
    server: {
      deps: {
        inline: [/^@automovie\//, /^automovie$/],
      },
    },
    testTimeout: 120_000,
  },
});
