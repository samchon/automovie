import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

interface IPackageManifest {
  name: string;
  private?: boolean;
}

/*
 * Verify the published installer and the generated production's build. The
 * workflow compiles the packages before this script packs them. Both installs
 * take place outside the workspace so local links cannot hide a broken tarball.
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
    const cli: string | undefined = archives.get("automovie");
    if (cli === undefined)
      throw new Error("The automovie package was not packed.");
    const overrides: string = workspaceOverrides(archives);
    const installer: string = path.join(temporary, "installer");
    const production: string = path.join(temporary, "production");

    fs.mkdirSync(installer);
    fs.writeFileSync(
      path.join(installer, "package.json"),
      JSON.stringify({ private: true, dependencies: { automovie: cli } }),
    );
    fs.writeFileSync(path.join(installer, "pnpm-workspace.yaml"), overrides);
    pnpm(installer, ["install", "--no-frozen-lockfile"]);
    pnpm(installer, ["exec", "automovie", "create", production]);

    // Keep the generated catalogs and bind only their package resolution.
    fs.appendFileSync(path.join(production, "pnpm-workspace.yaml"), overrides);
    pnpm(production, ["install", "--no-frozen-lockfile"]);
    pnpm(production, ["run", "build"]);
  } finally {
    fs.rmSync(temporary, { recursive: true });
  }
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
