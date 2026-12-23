import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieCliScaffold } from "../../scaffold";
import { INSTRUCTION_RECORD } from "../scaffold/INSTRUCTION_RECORD";
import { runCliCommand } from "./runCliCommand";

describe("runCliCommand", () => {
  test("dispatches create into the target with its typed name and exits 0", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const directory: string = path.join(root, "film");
      const status: number = await runCliCommand(
        ["node", "automovie", "create", directory, "--name", "demo-film"],
        root,
      );
      assert.equal(status, 0);
      const files: Record<string, string> = AutoMovieCliScaffold.create({
        kind: "production",
        name: "demo-film",
        title: "film",
      });
      assert.deepEqual(listFiles(directory), [...Object.keys(files), INSTRUCTION_RECORD].sort());
      assert.equal(fs.readFileSync(path.join(directory, "package.json"), "utf8"), files["package.json"]);
    });
  });

  test("exits 1 and writes nothing when create targets a nonempty directory without --force", async () => {
    await withRoot(async (root: string): Promise<void> => {
      fs.writeFileSync(path.join(root, "notes.txt"), "mine");
      const status: number = await runCliCommand(["node", "automovie", "create", root, "--name", "demo-film"], root);
      assert.equal(status, 1);
      assert.deepEqual(fs.readdirSync(root), ["notes.txt"]);
    });
  });

  test("creates a workspace in the working directory and adds a member to it", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(
        await runCliCommand(["node", "automovie", "create", ".", "--workspace", "--name", "studio"], root),
        0,
      );
      assert.equal(await runCliCommand(["node", "automovie", "add", "movies/demo"], root), 0);
      assert.equal(readName(root), "studio");
      assert.equal(readName(path.join(root, "movies", "demo")), "demo");
    });
  });

  test("without an installed host, prints help and exits 1 for a production command", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(await runCliCommand(["node", "automovie", "--help"], root), 0);
      assert.equal(await runCliCommand(["node", "automovie", "render", "--help"], root), 1);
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
      assert.equal(await runCliCommand(request, root), 7);
      assert.equal(await runCliCommand(["node", "automovie"], root), 7);
      assert.deepEqual(
        fs.readFileSync(path.join(root, "calls.txt"), "utf8").trimEnd().split("\n").map((line: string): unknown => JSON.parse(line)),
        [request, ["node", "automovie", "--help"]],
      );
    });
  });
});

/** The package name in a folder's `package.json`. */
function readName(directory: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8")).name;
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
