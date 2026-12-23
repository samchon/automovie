import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieCliScaffold } from "../../scaffold";
import { runCliCommand } from "./runCliCommand";

describe("runCliCommand", () => {
  test("dispatches create into the target with its typed name and exits 0", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const directory: string = path.join(root, "film");
      const status: number = await runCliCommand(
        ["node", "automovie", "create", directory, "--name", "demo-film"],
        root,
        root,
      );
      assert.equal(status, 0);
      const files: Record<string, string> = AutoMovieCliScaffold.create({ kind: "production", name: "demo-film" });
      assert.deepEqual(listFiles(directory), Object.keys(files).sort());
      assert.equal(fs.readFileSync(path.join(directory, "package.json"), "utf8"), files["package.json"]);
    });
  });

  test("exits 1 and writes nothing when create targets a nonempty directory without --force", async () => {
    await withRoot(async (root: string): Promise<void> => {
      fs.writeFileSync(path.join(root, "notes.txt"), "mine");
      const status: number = await runCliCommand(["node", "automovie", "create", root, "--name", "demo-film"], root, root);
      assert.equal(status, 1);
      assert.deepEqual(fs.readdirSync(root), ["notes.txt"]);
    });
  });

  test("names the files create . --force adds after the installed production's package.json", async () => {
    await withRoot(async (root: string): Promise<void> => {
      // A production whose README went missing; the working directory itself
      // would otherwise take the unattended prompt's automovie-examples.
      fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "kept-film" }));
      assert.equal(await runCliCommand(["node", "automovie", "create", ".", "--force"], root, root), 0);
      assert.deepEqual(readNames(root), ["# kept-film", "kept-film"]);
    });
  });

  test("names the files add --force adds after the workspace production's package.json", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(
        await runCliCommand(["node", "automovie", "create", ".", "--workspace", "--name", "studio"], root, root),
        0,
      );
      // Its directory name would otherwise derive "demo".
      const demo: string = path.join(root, "movies", "shorts", "demo");
      fs.mkdirSync(demo, { recursive: true });
      fs.writeFileSync(path.join(demo, "package.json"), JSON.stringify({ name: "kept-short" }));
      assert.equal(await runCliCommand(["node", "automovie", "add", "shorts/demo", "--force"], root, root), 0);
      assert.deepEqual(readNames(demo), ["# kept-short", "kept-short"]);
    });
  });

  test("without an installed host, prints help and exits 1 for a production command", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(await runCliCommand(["node", "automovie", "--help"], root, root), 0);
      assert.equal(await runCliCommand(["node", "automovie", "render", "--help"], root, root), 1);
      assert.deepEqual(fs.readdirSync(root), []);
    });
  });

  test("forwards the original vector to the production's own host", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const host: string = path.join(root, "node_modules", "@automovie", "host");
      fs.mkdirSync(host, { recursive: true });
      fs.writeFileSync(
        path.join(host, "package.json"),
        JSON.stringify({ name: "@automovie/host", exports: { "./executable": "./run.cjs" } }),
      );
      fs.writeFileSync(
        path.join(host, "run.cjs"),
        `exports.run = async (argv, root) => {
          require("node:fs").appendFileSync(require("node:path").join(root, "calls.txt"), JSON.stringify(argv) + "\\n");
          return 7;
        };`,
      );
      const request: string[] = ["node", "automovie", "later-command", "--out", "장면 1"];
      assert.equal(await runCliCommand(request, root, root), 7);
      assert.equal(await runCliCommand(["node", "automovie"], root, root), 7);
      assert.deepEqual(
        fs.readFileSync(path.join(root, "calls.txt"), "utf8").trimEnd().split("\n").map((line: string): unknown => JSON.parse(line)),
        [request, ["node", "automovie", "--help"]],
      );
    });
  });
});

/** The first line of a production's README and the name its package.json keeps. */
function readNames(directory: string): [string | undefined, unknown] {
  const manifest: { name?: unknown } = JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8"));
  return [fs.readFileSync(path.join(directory, "README.md"), "utf8").split("\n")[0], manifest.name];
}

/** Every file below a directory, as sorted forward-slash relative paths. */
function listFiles(directory: string): string[] {
  return fs
    .readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry: fs.Dirent): boolean => entry.isFile())
    .map((entry: fs.Dirent): string =>
      path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
    )
    .sort();
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-cli-")));
  try {
    await run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
