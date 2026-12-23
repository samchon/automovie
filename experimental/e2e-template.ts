import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { sdkArchiveErrors } from "../config/src/sdk/sdkArchiveErrors.ts";

interface IPackageManifest {
  name: string;
  private?: boolean;
  files?: string[];
}

/*
 * Verify a generated production against the checkout's packed packages. The
 * checkout's TypeScript CLI writes the scaffold. Installation, build, lint and
 * the SDK cases run in a temporary directory outside the workspace.
 */
function main(): void {
  const workspace: string = path.resolve(import.meta.dirname, "..");
  const temporary: string = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), "automovie-e2e-"),
  );
  try {
    const archives: Map<string, string> = pack(
      path.join(workspace, "packages"),
      path.join(temporary, "tarballs"),
    );
    const overrides: string = workspaceOverrides(archives);
    checkStandaloneLauncher(path.join(temporary, "launcher"), archives);
    const production: string = path.join(temporary, "production");
    pnpm(workspace, ["run", "automovie", "create", production]);

    // Keep the generated catalogs and bind only their package resolution.
    fs.appendFileSync(path.join(production, "pnpm-workspace.yaml"), overrides);
    pnpm(production, ["install", "--no-frozen-lockfile"]);
    pnpm(production, ["run", "build"]);

    // The new production builds with its starter's packages alone. The cases
    // then add the rest of the SDK through the catalog it was given.
    addSdkPackages(production, [...archives.keys()]);
    pnpm(production, ["install", "--no-frozen-lockfile"]);

    // An SDK user runs, composes and authors motion through the installed
    // package entries alone: the repository's SDK cases type-check against
    // the installed declarations and run against the installed packages.
    copySdkCases(workspace, production);
    pnpm(production, ["run", "lint"]);
    pnpm(production, ["test", "--include", "test_sdk_"]);
  } finally {
    fs.rmSync(temporary, { recursive: true });
  }
}

/** Declare every SDK package the production does not declare yet. */
function addSdkPackages(production: string, names: readonly string[]): void {
  const file: string = path.join(production, "package.json");
  const manifest: {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  } = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const name of names)
    if (manifest.devDependencies[name] === undefined)
      manifest.dependencies[name] ??= "catalog:automovie";
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
}

/** Check the launcher tarball outside every SDK dependency tree. */
function checkStandaloneLauncher(
  directory: string,
  archives: ReadonlyMap<string, string>,
): void {
  const launcher: string | undefined = archives.get("automovie");
  assert.ok(launcher);
  fs.mkdirSync(directory);
  fs.writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify({ private: true, dependencies: { automovie: launcher } }),
  );
  pnpm(directory, ["install", "--ignore-scripts", "--no-frozen-lockfile"]);
  // Isolate module lookup from the checkout's pnpm shim and global packages.
  const result: ReturnType<typeof spawnSync> = spawnSync(
    process.execPath,
    [
      "--no-global-search-paths",
      "--input-type=module",
      "--eval",
      `import assert from "node:assert/strict";
       import { createRequire } from "node:module";
       import { AutoMovieCliCommand } from "automovie";
       const load = createRequire(import.meta.resolve("automovie"));
       for (const name of ["@automovie/host", "@automovie/compiler", "@automovie/interface", "@automovie/exchange"])
         assert.throws(() => load.resolve(name), { code: "MODULE_NOT_FOUND" });
       assert.deepEqual(AutoMovieCliCommand.readArguments(["--help"]), { command: "help" });
       assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "create", "studio", "--workspace"]), 0);
       process.chdir("studio");
       assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "add", "movies/film"]), 0);`,
    ],
    { cwd: directory, stdio: "inherit" },
  );
  if (result.error) throw result.error;
  assert.equal(result.status, 0);
  const production: { devDependencies: Record<string, string> } = JSON.parse(
    fs.readFileSync(
      path.join(directory, "studio", "movies", "film", "package.json"),
      "utf8",
    ),
  );
  assert.equal(production.devDependencies["@automovie/host"], "catalog:automovie");
}

/*
 * Copy the SDK cases and their shared person fixture into the production test
 * tree with their relative paths intact.
 */
function copySdkCases(workspace: string, production: string): void {
  const source: string = path.join(workspace, "test", "src");
  const target: string = path.join(production, "test");
  const sdk: string = path.join("features", "sdk");
  fs.cpSync(
    path.join(source, "fixtures", "e2e-template-sdk"),
    path.join(target, sdk),
    { recursive: true },
  );
  const people: string = path.join("internal", "people");
  fs.mkdirSync(path.join(target, people), { recursive: true });
  for (const file of ["M_AVERAGE.ts", "IMotionHumanPerson.ts"])
    fs.copyFileSync(
      path.join(source, people, file),
      path.join(target, people, file),
    );
}

/* Use each public package's normal publish configuration. */
function pack(packages: string, destination: string): Map<string, string> {
  const archives: Map<string, string> = new Map();
  fs.mkdirSync(destination);
  for (const entry of fs.readdirSync(packages, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const directory: string = path.join(packages, entry.name);
    const manifestFile: string = path.join(directory, "package.json");
    if (!fs.existsSync(manifestFile)) continue;
    const manifest: IPackageManifest = JSON.parse(
      fs.readFileSync(manifestFile, "utf8"),
    ) as IPackageManifest;
    if (manifest.private === true) continue;
    const filename: string = `${manifest.name.replace(/^@/u, "").replace("/", "-")}.tgz`;
    const archive: string = path.join(destination, filename);
    pnpm(directory, ["pack", "--silent", "--out", archive]);
    if (manifest.name === "@automovie/human" || manifest.name === "@automovie/interface") {
      const listing = spawnSync("tar", ["-tzf", archive], {
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
      });
      if (listing.error) throw listing.error;
      assert.equal(listing.status, 0, listing.stderr);
      const entries = listing.stdout.trimEnd().split(/\r?\n/u)
        .map((file) => file.replace(/^package\//u, ""));
      assert.ok(manifest.files);
      const disk = ["src", "lib"].flatMap((root) =>
        fs.readdirSync(path.join(directory, root), { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join("/")),
      );
      assert.deepEqual(sdkArchiveErrors(manifest.files, disk, entries), []);
      // Remove a transitive module from an in-memory copy of this exact
      // archive listing. Never alter the tarball installed by the smoke test.
      const child = manifest.name === "@automovie/human" ? "generation/anatomy" : "human/parameters";
      for (const file of [`src/${child}/index.ts`, `lib/${child}/index.d.ts`, `lib/${child}/index.js`]) {
        const missing = entries.filter((entry) => entry !== file);
        assert.deepEqual(sdkArchiveErrors(manifest.files, disk, missing), [`Missing packed file ${file}`]);
      }
    }
    archives.set(manifest.name, `file:${archive.split(path.sep).join("/")}`);
  }
  return archives;
}

/* Force transitive AutoMovie dependencies to use this checkout's tarballs too. */
function workspaceOverrides(archives: ReadonlyMap<string, string>): string {
  const entries: string[] = Array.from(
    archives,
    ([name, archive]: [string, string]): string =>
      `  ${JSON.stringify(name)}: ${JSON.stringify(archive)}`,
  );
  return ["", "overrides:", ...entries, ""].join("\n");
}

/* Let PowerShell resolve the Windows pnpm shim and preserve each argument. */
function pnpm(cwd: string, args: string[]): void {
  const result: ReturnType<typeof spawnSync> =
    process.platform === "win32"
      ? spawnSync(
          "powershell.exe",
          [
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            powershellCommand(args),
          ],
          { cwd, stdio: "inherit" },
        )
      : spawnSync("pnpm", args, { cwd, stdio: "inherit" });
  if (result.error !== undefined) throw result.error;
  if (result.status !== 0)
    throw new Error(`pnpm ${args.join(" ")} failed in ${cwd}.`);
}

function powershellCommand(args: readonly string[]): string {
  const quoted: string[] = args.map(
    (arg: string): string => `'${arg.replaceAll("'", "''")}'`,
  );
  return `& pnpm ${quoted.join(" ")}; exit $LASTEXITCODE`;
}

main();
