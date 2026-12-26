import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieCliCommand } from "./AutoMovieCliCommand";

/** Package manifest version of this CLI package. */
const MANIFEST_VERSION: string = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../package.json"), "utf8"),
).version;

describe("AutoMovieCliCommand.run", () => {
  test("prints the package manifest version for --version and -v and exits 0", async () => {
    for (const flag of ["--version", "-v"]) {
      const result: ICaptured = await captureRun(["node", "automovie", flag]);
      assert.equal(result.status, 0);
      assert.equal(result.stdout, `${MANIFEST_VERSION}\n`);
      assert.equal(result.stderr, "");
    }
  });

  test("refuses invalid arguments and names on stderr with exit code 1", async () => {
    await withCwd(async (root: string): Promise<void> => {
      const badFlag: ICaptured = await captureRun([
        "node",
        "automovie",
        "--version",
        "extra",
      ]);
      assert.equal(badFlag.status, 1);
      assert.match(badFlag.stderr, /--version/u);

      const badName: ICaptured = await captureRun([
        "node",
        "automovie",
        "create",
        "film",
        "--name",
        "Bad Name",
      ]);
      assert.equal(badName.status, 1);
      assert.match(badName.stderr, /Bad Name/u);
      assert.deepEqual(fs.readdirSync(root), []);
    });
  });

  test("refuses create --force over a broken pnpm-workspace.yaml before writing anything", async () => {
    await withCwd(async (root: string): Promise<void> => {
      const file: string = path.join(root, "pnpm-workspace.yaml");
      const broken: string = "catalogs: [\n";
      fs.writeFileSync(file, broken);

      const result: ICaptured = await captureRun([
        "node",
        "automovie",
        "create",
        ".",
        "--force",
        "--name",
        "demo-film",
      ]);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /pnpm-workspace\.yaml/u);
      assert.deepEqual(fs.readdirSync(root), ["pnpm-workspace.yaml"]);
      assert.equal(fs.readFileSync(file, "utf8"), broken);
    });
  });

  test("refuses add --force into a regular file and add inside a standalone production", async () => {
    await withCwd(async (root: string): Promise<void> => {
      const workspace: string = path.join(root, "studio");
      const createdWorkspace: ICaptured = await captureRun([
        "node",
        "automovie",
        "create",
        workspace,
        "--workspace",
        "--name",
        "studio",
      ]);
      assert.equal(createdWorkspace.status, 0);

      const fileTarget: string = path.join(workspace, "notes.txt");
      fs.writeFileSync(fileTarget, "mine");
      const workspaceYaml: string = path.join(workspace, "pnpm-workspace.yaml");
      const beforeWorkspace: string = fs.readFileSync(workspaceYaml, "utf8");
      process.chdir(workspace);
      const addIntoFile: ICaptured = await captureRun([
        "node",
        "automovie",
        "add",
        "notes.txt",
        "--force",
      ]);
      assert.equal(addIntoFile.status, 1);
      assert.match(addIntoFile.stderr, /not a directory/u);
      assert.equal(fs.readFileSync(workspaceYaml, "utf8"), beforeWorkspace);
      assert.equal(fs.readFileSync(fileTarget, "utf8"), "mine");

      const standalone: string = path.join(root, "solo");
      process.chdir(root);
      const createdSolo: ICaptured = await captureRun([
        "node",
        "automovie",
        "create",
        standalone,
        "--name",
        "solo",
      ]);
      assert.equal(createdSolo.status, 0);

      const soloYaml: string = path.join(standalone, "pnpm-workspace.yaml");
      const beforeSolo: string = fs.readFileSync(soloYaml, "utf8");
      process.chdir(standalone);
      const addInSolo: ICaptured = await captureRun([
        "node",
        "automovie",
        "add",
        "movies/two",
      ]);
      assert.equal(addInSolo.status, 1);
      assert.match(addInSolo.stderr, /packages/u);
      assert.equal(fs.readFileSync(soloYaml, "utf8"), beforeSolo);
      assert.equal(fs.existsSync(path.join(standalone, "movies")), false);
    });
  });
});

interface ICaptured {
  status: number;
  stdout: string;
  stderr: string;
}

/** Run `AutoMovieCliCommand.run` while capturing stdout and stderr. */
async function captureRun(argv: readonly string[]): Promise<ICaptured> {
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];
  const writeOut = process.stdout.write.bind(process.stdout);
  const writeErr = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: unknown): boolean => {
    stdoutChunks.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: unknown): boolean => {
    stderrChunks.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  try {
    const status: number = await AutoMovieCliCommand.run(argv);
    return {
      status,
      stdout: stdoutChunks.join(""),
      stderr: stderrChunks.join(""),
    };
  } finally {
    process.stdout.write = writeOut;
    process.stderr.write = writeErr;
  }
}

/** Run inside a temporary working directory and restore `process.cwd()`. */
async function withCwd(run: (root: string) => Promise<void>): Promise<void> {
  const previous: string = process.cwd();
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-cmd-")),
  );
  try {
    process.chdir(root);
    await run(root);
  } finally {
    process.chdir(previous);
    fs.rmSync(root, { recursive: true, force: true });
  }
}
